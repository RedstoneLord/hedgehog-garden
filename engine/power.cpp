#include "math.hpp"
namespace {
using namespace estate;
constexpr int capacity=4096;
Point anchors[capacity], consumers[capacity];
int order[capacity], parents[capacity], components[capacity], consumer_components[capacity];
}
WASM_EXPORT double* power_anchors_buffer() {return &anchors[0].x;}
WASM_EXPORT double* power_consumers_buffer() {return &consumers[0].x;}
WASM_EXPORT int* power_order_buffer() {return order;}
WASM_EXPORT int* power_parents_buffer() {return parents;}
WASM_EXPORT int* power_components_buffer() {return components;}
WASM_EXPORT int* power_assignments_buffer() {return consumer_components;}
WASM_EXPORT int power_limit() {return capacity;}

WASM_EXPORT int power_networks(int count,int loads,double wire_range,double coverage) {
    if (count<0 || count>capacity || loads<0 || loads>capacity) return -1;
    for (int i=0;i<count;i++) {components[i]=-1;parents[i]=-1;}
    int tail=0, networks=0;
    // Retain breadth-first order, including tie order of consumer connections.
    for (int i=0;i<count;i++) {
        if (components[i]>=0) continue;
        int head=tail;
        components[i]=networks;
        order[tail++]=i;
        while (head<tail) {
            const int node=order[head++];
            for (int other=0;other<count;other++) {
                if (components[other]>=0 || distance(anchors[node],anchors[other])>wire_range) continue;
                components[other]=networks;
                parents[other]=node;
                order[tail++]=other;
            }
        }
        networks++;
    }
    for (int i=0;i<loads;i++) {
        int closest=-1;
        double nearest=coverage;
        for (int j=0;j<tail;j++) {
            const int node=order[j];
            const double gap=distance(anchors[node],consumers[i]);
            if (gap>nearest) continue;
            nearest=gap;
            closest=components[node];
        }
        consumer_components[i]=closest;
    }
    return networks;
}

// A full dispatch step: overload shedding, generator dispatch, storage draw,
// and charging. Fuel inventory and wear events are applied by the domain layer.
namespace {
struct Consumer {double demand,interruptible,suspended;};
struct Thermal {double capacity,spent;};
struct Bank {double capacity,charge,changed;};
Consumer demands[capacity];
Thermal thermal[capacity];
Bank banks[capacity];
double dispatch_result[3];
}
WASM_EXPORT double* power_demands_buffer() {return &demands[0].demand;}
WASM_EXPORT double* power_thermal_buffer() {return &thermal[0].capacity;}
WASM_EXPORT double* power_banks_buffer() {return &banks[0].capacity;}
WASM_EXPORT double* power_dispatch_result() {return dispatch_result;}
WASM_EXPORT int dispatch_power(int loads,int generators,int storage,double renewable,double seconds,double charge_rate,double draw_rate,int protection) {
    using namespace estate;
    if (loads<0 || loads>capacity || generators<0 || generators>capacity || storage<0 || storage>capacity || seconds<=0) return 0;
    double demand=0, thermal_supply=0;
    for (int i=0;i<loads;i++) {demand+=demands[i].demand;demands[i].suspended=0;}
    for (int i=0;i<generators;i++) thermal_supply+=thermal[i].capacity;
    const double supply=renewable+thermal_supply;
    if (protection && supply<demand) for (int i=0;i<loads;i++) {
        if (demand<=supply) break;
        if (demands[i].demand && demands[i].interruptible) {
            demand-=demands[i].demand;
            demands[i].suspended=1;
        }
    }
    double charging=0;
    for (int i=0;i<storage;i++) banks[i].changed=0;
    if (demand>0 && supply>=demand) {
        for (int i=0;i<storage;i++) charging+=(banks[i].capacity-banks[i].charge)/seconds;
        charging=minimum(charge_rate,charging);
    }
    double remaining=maximum(0,demand+charging-renewable);
    for (int i=0;i<generators;i++) {
        thermal[i].spent=minimum(remaining,thermal[i].capacity);
        remaining-=thermal[i].spent;
    }
    const double served=maximum(0,demand-remaining);
    double storage_need=demand-served;
    for (int i=0;i<storage;i++) if (storage_need>0 && banks[i].charge>0) {
        const double drawn=minimum(draw_rate,minimum(storage_need,banks[i].charge/seconds));
        banks[i].charge-=drawn*seconds;
        banks[i].changed=1;
        storage_need-=drawn;
    }
    double surplus=maximum(0,charging-remaining);
    for (int i=0;i<storage;i++) if (surplus>0) {
        const double stored=minimum(surplus,(banks[i].capacity-banks[i].charge)/seconds);
        banks[i].charge+=stored*seconds;
        banks[i].changed=1;
        surplus-=stored;
    }
    dispatch_result[0]=supply;
    dispatch_result[1]=demand;
    dispatch_result[2]=demand ? (demand-storage_need)/demand : 0;
    return 1;
}
