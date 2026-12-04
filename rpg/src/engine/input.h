// Keyboard, mouse, gamepad and touch state, refreshed once per frame from SDL events.
// Key names follow the web's KeyboardEvent.code ("KeyW", "Space", "ShiftLeft") so bindings read the same everywhere.
#pragma once
#include <cstdint>
#include <map>
#include <set>
#include <string>
#include <vector>

namespace hc {

struct KeyPress {
    std::string code;
    bool shift = false, repeat = false;
};

struct MouseClick {
    int button = 0;   // 0 left, 2 right
    double x = 0, y = 0;
    bool touch = false;   // made by a finger in a menu, not a real mouse
};

// A finger on a touch screen, in device pixels. x0/y0 is where it came down.
struct Finger {
    int64_t id = 0;
    double x = 0, y = 0, x0 = 0, y0 = 0;
};

// How a lone finger acts while a menu is open. In play the app reads the fingers itself.
//   Drag:   it is a mouse button held down (press on touch, drag, release): the bag's drag and drop
//   Scroll: a tap is a click where it lifts; a swipe up or down scrolls (wheel steps) instead
enum class FingerMode { Off, Drag, Scroll };

class Input {
  public:
    void poll();   // drains SDL events

    // ── this frame ──
    std::vector<KeyPress> presses;
    std::vector<MouseClick> clicks;
    std::vector<MouseClick> releases;      // mouse buttons let go this frame (for drag and drop)
    std::vector<std::string> padPresses;   // gamepad buttons that went down this frame
    double wheel = 0;
    bool quit = false, resized = false, mouseMoved = false, lostFocus = false;

    // ── held state ──
    std::set<std::string> keys;
    double mouseX = 0, mouseY = 0;
    bool mouseLeft = false, mouseRight = false, mouseUsed = false;
    bool padConnected = false;

    // ── touch ──
    std::vector<Finger> fingers;                  // on the screen now
    std::vector<Finger> fingerDowns, fingerUps;   // came down / lifted this frame
    bool touched = false;                         // any finger event this frame
    // Set by the app before poll():
    FingerMode fingerMode = FingerMode::Off;
    double viewW = 1, viewH = 1;                  // canvas size in device pixels (SDL gives finger positions as 0..1)
    double fingerSlop = 24;                       // device pixels a tap may wander
    double scrollStep = 80;                       // device pixels of swipe per list step
    double padLX = 0, padLY = 0, padRX = 0, padRY = 0;   // sticks after dead zone; the d-pad overrides the left stick
    std::set<std::string> padHeld;

    bool down(const std::string& code) const { return keys.count(code) > 0; }
    bool shift() const { return down("ShiftLeft") || down("ShiftRight"); }
    bool padActive() const { return !padPresses.empty() || padLX != 0 || padLY != 0 || padRX != 0 || padRY != 0 || !padHeld.empty(); }

  private:
    void* pad_ = nullptr;
    int64_t mouseFinger_ = -1;   // the finger standing in for the mouse in a menu
    bool fingerSwiped_ = false;
    double scrollAcc_ = 0, scrollLastY_ = 0;
    void fingerEvent(int type, int64_t id, double nx, double ny);
    std::set<std::string> padPrev_;
};

// Printable name of a key code for the interface ("ShiftLeft" -> "Shift").
std::string keyLabel(const std::string& code);

}   // namespace hc
