#include "math.hpp"

namespace {
using namespace estate;
#include "world.generated.hpp"

constexpr int pixel = 6;
constexpr int cell = 24;
constexpr int pixel_columns = world_width / pixel;
constexpr int pixel_rows = world_height / pixel;
constexpr int columns = world_width / cell;
constexpr int rows = world_height / cell;
constexpr int cells = columns * rows;
constexpr int garden_capacity = 2048;
constexpr int fence_capacity = 4096;

unsigned char terrain_cache[pixel_columns * pixel_rows];
unsigned char surface[cells];
double edge_costs[cells * 4];
double scores[cells], target_costs[cells];
int parents[cells];
unsigned int marks[cells], target_marks[cells], version = 0;
Point path_buffer[cells + 1];
double path_cost;

struct Candidate {
    int id;
    double cost;
    double priority;
};
Heap<Candidate,cells * 2> heap;

template<unsigned int N>
double nearby(Point p, const Segment (&segments)[N], double limit) {
    double shortest = limit * limit;
    for (const Segment& s : segments) {
        if (p.x < s.min_x - limit || p.x > s.max_x + limit || p.y < s.min_y - limit || p.y > s.max_y + limit) continue;
        const double fraction = clamp(((p.x-s.x)*s.dx + (p.y-s.y)*s.dy)*s.inverse,0,1);
        const double dx = p.x-s.x-fraction*s.dx, dy = p.y-s.y-fraction*s.dy;
        shortest = minimum(shortest,dx*dx+dy*dy);
    }
    return __builtin_sqrt(shortest);
}

int classify(Point p) {
    const double x = p.x - 2707, y = p.y - 1479;
    if (absolute(x) < 83 && absolute(y) < 49) {
        const double length = distance({180,49},{0,0});
        const double vx = 180/length, vy = -49/length;
        if (absolute(x*vx+y*vy) < 76 && absolute(-x*vy+y*vx) < 29) return 2;
    }
    if (nearby(p,water_segments,64) < 45) return 3;
    if (nearby(p,road_segments,31) < 21) return 2;
    return 1;
}
int terrain(Point p) {
    const int col = static_cast<int>(__builtin_floor(p.x / pixel));
    const int row = static_cast<int>(__builtin_floor(p.y / pixel));
    const int x = col - world_x / pixel, y = row - world_y / pixel;
    const Point center{(col+.5)*pixel,(row+.5)*pixel};
    if (x < 0 || x >= pixel_columns || y < 0 || y >= pixel_rows) return classify(center);
    unsigned char& value = terrain_cache[y*pixel_columns+x];
    if (!value) value = classify(center);
    return value;
}
double line_cost(Point from, Point to) {
    const double length = distance(from,to);
    const int samples = static_cast<int>(maximum(1,__builtin_ceil(length/(pixel/2.0))));
    double cost = 0;
    for (int i=0; i<=samples; i++) {
        const double t = static_cast<double>(i)/samples;
        const int kind = terrain({from.x+(to.x-from.x)*t,from.y+(to.y-from.y)*t});
        if (kind == 3) return infinity;
        const double weight = i == 0 || i == samples ? .5 : 1;
        cost += weight / (kind == 2 ? road_speed : 1);
    }
    return cost*length/samples;
}
Point cell_point(int id) {
    return {world_x+((id%columns)+.5)*cell,world_y+((id/columns)+.5)*cell};
}
bool passable(int id) {
    if (!surface[id]) surface[id] = terrain(cell_point(id)) == 3 ? 2 : 1;
    return surface[id] == 1;
}
double edge_cost(int a,int b) {
    const int difference = a < b ? b-a : a-b;
    const int direction = difference == 1 ? 0 : difference == columns-1 ? 1 : difference == columns ? 2 : 3;
    double& value = edge_costs[(a < b ? a : b)*4+direction];
    if (!value) value = line_cost(cell_point(a),cell_point(b));
    return value;
}
template<class Function>
void connect(Point point, Function accept) {
    const int x = static_cast<int>(__builtin_floor((point.x-world_x)/cell));
    const int y = static_cast<int>(__builtin_floor((point.y-world_y)/cell));
    for (int dy=-1;dy<=1;dy++) for (int dx=-1;dx<=1;dx++) {
        if (x+dx<0 || x+dx>=columns || y+dy<0 || y+dy>=rows) continue;
        const int id = (y+dy)*columns+x+dx;
        if (!passable(id)) continue;
        const double cost = line_cost(point,cell_point(id));
        if (cost < infinity) accept(id,cost);
    }
}
int compact(Point from,int count) {
    int written=0;
    Point start=from;
    for (int i=0;i<count;) {
        int last=i;
        double cost=line_cost(start,path_buffer[i]);
        for (int next=i+1;next<count && next<i+10;next++) {
            cost+=line_cost(path_buffer[next-1],path_buffer[next]);
            if (line_cost(start,path_buffer[next])<=cost*1.025) last=next;
        }
        start=path_buffer[last];
        // The compacted prefix never overlaps the unconsumed input.
        path_buffer[written++]=start;
        i=last+1;
    }
    return written;
}

Point garden_nodes[garden_capacity];
struct Fence { double vertical,boundary,low,high; };
Fence garden_fences[fence_capacity];
bool clear(Point a,Point b,int count) {
    for (int index=0;index<count;index++) {
        const Fence& fence=garden_fences[index];
        const double start=fence.vertical ? a.x : a.y, end=fence.vertical ? b.x : b.y;
        if (start==end || (start-fence.boundary)*(end-fence.boundary)>0) continue;
        const double mix=(fence.boundary-start)/(end-start);
        const double at=fence.vertical ? a.y+mix*(b.y-a.y) : a.x+mix*(b.x-a.x);
        if (at>=fence.low && at<=fence.high) return false;
    }
    return true;
}

} // namespace

WASM_EXPORT int terrain_kind(double x,double y) { return terrain({x,y}); }
WASM_EXPORT double river_distance(double x,double y) { return nearby(Point{x,y},water_segments,6000); }
WASM_EXPORT double road_distance(double x,double y) { return nearby(Point{x,y},road_segments,6000); }
WASM_EXPORT double movement_cost(double x,double y,double tx,double ty) { return line_cost({x,y},{tx,ty}); }
WASM_EXPORT double* route_points() { return &path_buffer[0].x; }
WASM_EXPORT double route_cost() { return path_cost; }

WASM_EXPORT int grid_route(double x,double y,double tx,double ty,double direct) {
    const Point from{x,y}, to{tx,ty};
    const int dx[]={-1,1,0,0,-1,-1,1,1};
    const int dy[]={0,0,-1,1,-1,1,-1,1};
    if (++version==0) {
        for (int i=0;i<cells;i++) marks[i]=target_marks[i]=0;
        version=1;
    }
    heap.size=0;
    connect(to,[](int id,double cost){target_marks[id]=version;target_costs[id]=cost;});
    bool capacity=true;
    connect(from,[&](int id,double cost){
        marks[id]=version;scores[id]=cost;parents[id]=-1;
        capacity &= heap.push({id,cost,cost+distance(cell_point(id),to)/road_speed});
    });
    if (!capacity) return -1;
    double best=direct;
    int finish=-1;
    while (heap.size) {
        const Candidate current=heap.pop();
        const int id=current.id;
        if (current.priority>=best) break;
        if (marks[id]!=version || scores[id]!=current.cost) continue;
        if (target_marks[id]==version && current.cost+target_costs[id]<best) {
            best=current.cost+target_costs[id];
            finish=id;
        }
        const int cx=id%columns, cy=id/columns;
        for (int direction=0;direction<8;direction++) {
            const int nx=cx+dx[direction], ny=cy+dy[direction];
            if (nx<0 || nx>=columns || ny<0 || ny>=rows) continue;
            const int next=ny*columns+nx;
            if (!passable(next)) continue;
            const double cost=current.cost+edge_cost(id,next);
            if (cost>= (marks[next]==version ? scores[next] : infinity)) continue;
            marks[next]=version;scores[next]=cost;parents[next]=id;
            if (!heap.push({next,cost,cost+distance(cell_point(next),to)/road_speed})) return -1;
        }
    }
    if (best==infinity) return 0;
    int count=0;
    path_buffer[count++]=to;
    for (int id=finish;id!=-1;id=parents[id]) {
        if (count>cells) return -1;
        path_buffer[count++]=cell_point(id);
    }
    for (int i=0;i<count/2;i++) {
        const Point point=path_buffer[i];
        path_buffer[i]=path_buffer[count-i-1];
        path_buffer[count-i-1]=point;
    }
    path_cost=best;
    return compact(from,count);
}

WASM_EXPORT double* garden_nodes_buffer() { return &garden_nodes[0].x; }
WASM_EXPORT double* garden_fences_buffer() { return &garden_fences[0].vertical; }
WASM_EXPORT int garden_nodes_limit() { return garden_capacity; }
WASM_EXPORT int garden_fences_limit() { return fence_capacity; }

WASM_EXPORT int garden_route(int count,int fences) {
    if (count<2 || count>garden_capacity || fences<0 || fences>fence_capacity) return -1;
    heap.size=0;
    for (int i=0;i<count;i++) {scores[i]=infinity;parents[i]=0;}
    scores[0]=0;
    heap.push({0,0,0});
    while (heap.size) {
        const Candidate current=heap.pop();
        const int id=current.id;
        if (current.priority!=scores[id]) continue;
        if (id==1) {
            int length=0;
            path_buffer[length++]=garden_nodes[1];
            for (int previous=parents[id];previous;previous=parents[previous]) {
                if (length>=count) return -1;
                path_buffer[length++]=garden_nodes[previous];
            }
            for (int i=0;i<length/2;i++) {
                const Point point=path_buffer[i];
                path_buffer[i]=path_buffer[length-1-i];
                path_buffer[length-1-i]=point;
            }
            path_cost=current.priority;
            return length;
        }
        for (int next=1;next<count;next++) {
            if (next==id || scores[id]+distance(garden_nodes[id],garden_nodes[next])/paved_speed>=scores[next]
                || !clear(garden_nodes[id],garden_nodes[next],fences)) continue;
            const double cost=scores[id]+line_cost(garden_nodes[id],garden_nodes[next]);
            if (cost>=scores[next]) continue;
            scores[next]=cost;parents[next]=id;
            if (!heap.push({next,cost,cost})) return -1;
        }
    }
    return 0;
}

namespace {
constexpr int custom_road_capacity = 16384;
struct CustomRoad {Point from,to;double level;};
CustomRoad custom_roads[custom_road_capacity];
}
WASM_EXPORT double* custom_roads_buffer() {return &custom_roads[0].from.x;}
WASM_EXPORT int custom_roads_limit() {return custom_road_capacity;}
WASM_EXPORT int custom_road_level(double x,double y,int count,double width) {
    if (count<0 || count>custom_road_capacity) return -1;
    const Point point{x,y};
    int level=0;
    for (int i=0;i<count;i++) {
        const CustomRoad& road=custom_roads[i];
        if (road.level<=level) continue;
        if (x<minimum(road.from.x,road.to.x)-width || x>maximum(road.from.x,road.to.x)+width
            || y<minimum(road.from.y,road.to.y)-width || y>maximum(road.from.y,road.to.y)+width) continue;
        const double dx=road.to.x-road.from.x,dy=road.to.y-road.from.y;
        const double denominator=dx*dx+dy*dy;
        if (denominator==0) continue;
        const double t=clamp(((x-road.from.x)*dx+(y-road.from.y)*dy)/denominator,0,1);
        if (distance(point,{road.from.x+t*dx,road.from.y+t*dy})<width) {
            level=static_cast<int>(road.level);
            if (level==2) break;
        }
    }
    return level;
}
