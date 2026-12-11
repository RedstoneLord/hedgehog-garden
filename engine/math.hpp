#pragma once

#define WASM_EXPORT extern "C" __attribute__((visibility("default")))

namespace estate {

constexpr double infinity = __builtin_inf();
constexpr double minimum(double a, double b) { return a < b ? a : b; }
constexpr double maximum(double a, double b) { return a > b ? a : b; }
constexpr double absolute(double x) { return x < 0 ? -x : x; }
constexpr double clamp(double x, double low, double high) { return maximum(low, minimum(high, x)); }

struct Point {
    double x;
    double y;
};

// Scale each term as Math.hypot does. Matching the reference calculation
// matters for path costs and for equal-priority heap entries.
inline double distance(Point a, Point b) {
    const double x = absolute(a.x - b.x);
    const double y = absolute(a.y - b.y);
    const double scale = maximum(x, y);
    if (scale == 0) return 0;
    const double u = x / scale;
    const double v = y / scale;
    return __builtin_sqrt(u * u + v * v) * scale;
}

struct Segment {
    double x, y, dx, dy, inverse, min_x, max_x, min_y, max_y;
};

constexpr Segment segment(double x, double y, double end_x, double end_y) {
    const double dx = end_x - x, dy = end_y - y;
    return {x,y,dx,dy,1 / (dx * dx + dy * dy),
        minimum(x,end_x),maximum(x,end_x),minimum(y,end_y),maximum(y,end_y)};
}

template<class T, int Capacity>
struct Heap {
    T items[Capacity];
    int size = 0;

    bool push(T item) {
        if (size == Capacity) return false;
        int index = size++;
        while (index > 0) {
            const int parent = (index - 1) / 2;
            if (items[parent].priority <= item.priority) break;
            items[index] = items[parent];
            index = parent;
        }
        items[index] = item;
        return true;
    }

    T pop() {
        const T first = items[0];
        const T last = items[--size];
        if (!size) return first;
        int index = 0;
        while (index * 2 + 1 < size) {
            const int left = index * 2 + 1, right = left + 1;
            const int next = right < size && items[right].priority < items[left].priority ? right : left;
            if (items[next].priority >= last.priority) break;
            items[index] = items[next];
            index = next;
        }
        items[index] = last;
        return first;
    }
};

} // namespace estate
