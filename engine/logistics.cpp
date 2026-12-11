#include "math.hpp"

namespace {
constexpr int max_sites=1024;
constexpr int max_goods=128;
constexpr int max_shipments=8192;
struct Shipment {
    double source,destination,drop,item,amount,drop_amount,loaded,incoming;
};
Shipment shipments[max_shipments];
double reserved[max_sites*max_goods], incoming[max_sites*max_goods];
}

WASM_EXPORT double* shipment_buffer() { return &shipments[0].source; }
WASM_EXPORT double* reservation_buffer() { return reserved; }
WASM_EXPORT double* incoming_buffer() { return incoming; }
WASM_EXPORT int shipment_limit() { return max_shipments; }
WASM_EXPORT int site_limit() { return max_sites; }
WASM_EXPORT int goods_limit() { return max_goods; }

WASM_EXPORT int index_shipments(int count,int sites,int goods) {
    if (count<0 || count>max_shipments || sites<0 || sites>max_sites || goods<=0 || goods>max_goods) return 0;
    for (int i=0;i<sites*goods;i++) reserved[i]=incoming[i]=0;
    auto valid=[&](int site,int item){return site>=0 && site<sites && item>=0 && item<goods;};
    for (int i=0;i<count;i++) {
        const Shipment& shipment=shipments[i];
        const int item=static_cast<int>(shipment.item);
        const int source=static_cast<int>(shipment.source);
        const int destination=static_cast<int>(shipment.destination);
        const int drop=static_cast<int>(shipment.drop);
        if (!shipment.loaded && valid(source,item)) reserved[source*goods+item]+=shipment.amount;
        if (!shipment.incoming) continue;
        if (valid(destination,item)) incoming[destination*goods+item]+=shipment.amount-shipment.drop_amount;
        if (valid(drop,item)) incoming[drop*goods+item]+=shipment.drop_amount;
    }
    return 1;
}
