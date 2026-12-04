// Touch controls for phones and tablets: a floating stick under the left thumb, action buttons under the right
// (attack and crossbow can be held), a row of buttons for the menus, and taps on the action bar and on the
// "Talk / Open" prompt. Sizes are set in CSS pixels so they stay finger-sized whatever the screen's density.
// Menus are worked with plain taps and swipes: Input turns a lone finger into clicks and wheel steps there.
#include "app/app.h"
#include "app/palette.h"
#include "engine/platform.h"

#include <cmath>

namespace hc {

namespace {
constexpr double STICK_R = 52;      // CSS px: how far the knob travels
constexpr double ATTACK_R = 42;     // CSS px: the big button
constexpr double SMALL_R = 27;      // CSS px: roll, crossbow, use
constexpr double MENU_H = 34;       // CSS px: the menu buttons along the top
constexpr double EDGE = 14;         // CSS px from the screen's edges
}   // namespace

// Interface units for a length in CSS pixels
double App::css(double px) const { return px * g_.pixelRatio() / ui_; }

bool App::touchMode() const { return scheme_ == Scheme::Touch; }

// Where everything goes this frame. The action bar along the bottom is measured by drawHud (hudBar_); on a narrow
// (portrait) screen it spans the whole width, so the stick and the buttons sit above it instead of beside it.
void App::touchLayout() {
    const double W = uiW(), H = uiH();
    const double stickR = css(STICK_R), atkR = css(ATTACK_R), smallR = css(SMALL_R), edge = css(EDGE);
    const double barLeft = hudBar_[0], barRight = hudBar_[0] + hudBar_[2], barTop = hudBar_[1];
    // the stick's resting place, bottom left
    double sx = edge + stickR * 1.35, sy = H - edge - stickR * 1.35;
    if (barLeft > 0 && sx + stickR * 1.35 > barLeft) sy = barTop - edge - stickR * 1.35;
    stickHomeX_ = sx;
    stickHomeY_ = sy;
    // attack bottom right, the small buttons in an arc around it
    double ax = W - edge - atkR * 1.1, ay = H - edge - atkR * 1.1;
    if (barRight > 0 && ax - atkR - smallR * 2.4 < barRight) ay = barTop - edge - atkR * 1.1;
    touchBtns_.clear();
    touchBtns_.push_back({"attack", ax, ay, atkR});
    const double d = atkR + smallR + css(12);
    const struct {
        const char* action;
        double deg;
    } ring[] = {{"dodge", 180}, {"shoot", 226}, {"interact", 272}};
    for (const auto& b : ring) {
        const double a = b.deg * PI / 180;
        touchBtns_.push_back({b.action, ax + std::cos(a) * d, ay + std::sin(a) * d, smallR});
    }
    // menu buttons: a row along the top left (a column on a tall screen)
    touchMenu_.clear();
    static const char* MENU[][2] = {{"pause", "Menu"}, {"bag", "Bag"}, {"quests", "Quests"}, {"map", "Map"}, {"craft", "Craft"}, {"skills", "Skills"}};
    const bool column = H > W;
    const double h = css(MENU_H), gap = css(6), fs = std::max(11.0, h * 0.42);
    double x = edge, y = edge;
    double colW = 0;
    for (const auto& m : MENU) colW = std::max(colW, textW(m[1], fs, 1) + h * 0.9);
    for (const auto& m : MENU) {
        const double w = column ? colW : textW(m[1], fs, 1) + h * 0.9;
        touchMenu_.push_back({m[0], x, y, w, h});
        touchMenu_.back().label = m[1];
        if (column) y += h + gap;
        else x += w + gap;
    }
    touchMenuBottom_ = column ? y : y + h + gap;
}

// Reads the fingers while playing: each new finger takes a job (a button, the stick, a bar slot) and keeps it until it lifts.
void App::touchInput() {
    Sim& sim = *sim_;
    if (sim.mode != Mode::Play || sim.fade) {
        fingerJobs_.clear();
        stickFinger_ = -1;
        touchMoveX_ = touchMoveY_ = 0;
        touchAttack_ = touchShoot_ = false;
        return;
    }
    touchLayout();
    for (const auto& f : in_.fingerUps) {
        fingerJobs_.erase(f.id);
        if (f.id == stickFinger_) stickFinger_ = -1;
    }
    for (const auto& f : in_.fingerDowns) {
        const double ux = f.x / ui_, uy = f.y / ui_;
        std::string job;
        for (const auto& m : touchMenu_)
            if (ux >= m.x - css(4) && ux < m.x + m.w + css(4) && uy >= m.y - css(4) && uy < m.y + m.h + css(4)) job = "menu:" + m.action;
        if (job.empty())
            for (const auto& b : touchBtns_)
                if (std::hypot(ux - b.x, uy - b.y) < b.r * 1.3) job = b.action;
        if (job.empty())
            for (const auto& s : hudSlots_)
                if (!s.action.empty() && ux >= s.x && ux < s.x + s.w && uy >= s.y && uy < s.y + s.h) job = s.action;
        if (job.empty() && promptShown_ && ux >= prompt_[0] - css(8) && ux < prompt_[0] + prompt_[2] + css(8) && uy >= prompt_[1] - css(8) && uy < prompt_[1] + prompt_[3] + css(8))
            job = "interact";
        if (job.empty() && ux < uiW() * 0.5 && uy > touchMenuBottom_) {   // anywhere on the left half: the stick appears under the thumb
            job = "stick";
            stickFinger_ = f.id;
            stickBaseX_ = ux;
            stickBaseY_ = uy;
        }
        if (job.empty()) continue;
        fingerJobs_[f.id] = job;
        if (job.rfind("menu:", 0) == 0) {
            const std::string a = job.substr(5);
            if (a == "pause") openPause();
            else playAction(a, Scheme::Touch);
            fingerJobs_.clear();   // a menu is open now: the play fingers are done
            stickFinger_ = -1;
            break;
        }
        if (job != "stick") playAction(job, Scheme::Touch);   // attack and crossbow fire at once, and keep going while held
    }
    // held buttons and the stick
    touchAttack_ = touchShoot_ = false;
    touchMoveX_ = touchMoveY_ = 0;
    for (const auto& f : in_.fingers) {
        auto it = fingerJobs_.find(f.id);
        if (it == fingerJobs_.end()) continue;
        if (it->second == "attack") touchAttack_ = true;
        if (it->second == "shoot") touchShoot_ = true;
        if (f.id == stickFinger_) {
            const double R = css(STICK_R), ux = f.x / ui_, uy = f.y / ui_;
            double dx = ux - stickBaseX_, dy = uy - stickBaseY_;
            const double len = std::hypot(dx, dy);
            if (len > R) {   // the base follows a thumb that runs past the edge
                stickBaseX_ += dx * (1 - R / len);
                stickBaseY_ += dy * (1 - R / len);
                dx = ux - stickBaseX_;
                dy = uy - stickBaseY_;
            }
            const double k = std::min(1.0, std::hypot(dx, dy) / R);
            if (k > 0.18) {   // a small dead zone, then any angle; barely tilted walks slowly (the sim does that)
                const double l = std::hypot(dx, dy);
                touchMoveX_ = dx / l * k;
                touchMoveY_ = dy / l * k;
            }
            stickX_ = ux;
            stickY_ = uy;
        }
    }
}

void App::drawTouch() {
    Sim& sim = *sim_;
    if (!touchMode() || sim.mode != Mode::Play) return;
    touchLayout();
    auto held = [&](const std::string& action) {
        for (const auto& f : in_.fingers) {
            auto it = fingerJobs_.find(f.id);
            if (it != fingerJobs_.end() && it->second == action) return true;
        }
        return false;
    };
    auto disc = [&](double cx, double cy, double r, double alpha) {   // a dark glass disc in a brass ring: the globes' art, small
        g_.setAlpha(alpha);
        g_.draw(spr_.ui.orbBack, cx - r, cy - r, r * 2, r * 2);
        g_.draw(spr_.ui.orbFrame, cx - r, cy - r, r * 2, r * 2);
        g_.setAlpha(1);
    };

    // the stick: where the thumb is, or faintly at its resting place
    const double R = css(STICK_R);
    const bool on = stickFinger_ >= 0;
    const double bx = on ? stickBaseX_ : stickHomeX_, by = on ? stickBaseY_ : stickHomeY_;
    disc(bx, by, R * 1.25, on ? 0.55 : 0.3);
    double kx = bx, ky = by;
    if (on) {
        const double dx = stickX_ - bx, dy = stickY_ - by, l = std::hypot(dx, dy);
        kx = bx + (l > R ? dx / l * R : dx);
        ky = by + (l > R ? dy / l * R : dy);
    }
    g_.setAlpha(on ? 0.9 : 0.45);
    g_.draw(spr_.ui.orbGlass, kx - R * 0.5, ky - R * 0.5, R, R);
    g_.draw(spr_.ui.orbFrame, kx - R * 0.5, ky - R * 0.5, R, R);
    g_.setAlpha(1);
    if (!on && sim.time < 60 * 40) shadowText("Move", bx, by + R * 1.25 + css(14), pal::ltMuted, std::max(11.0, css(12)), 1, Align::Center);

    // action buttons
    for (const auto& b : touchBtns_) {
        const bool down = held(b.action);
        const bool lit = b.action == "interact" && sim.focus.kind != Focus::Kind::None;
        if (b.action == "interact" && !lit && !down) {   // nothing to use: the button rests faintly
            disc(b.x, b.y, b.r, 0.35);
            shadowText("Use", b.x, b.y + b.r * 0.2, pal::ltMuted, std::max(10.0, b.r * 0.5), 1, Align::Center);
            continue;
        }
        disc(b.x, b.y, b.r * (down ? 0.94 : 1), down ? 0.95 : 0.75);
        if (lit) g_.drawTinted(spr_.glow, b.x - b.r * 1.4, b.y - b.r * 1.4, b.r * 2.8, b.r * 2.8, Color(255, 210, 120, static_cast<uint8_t>(60 + 40 * std::sin(sim.tickCount * 0.12))), true);
        const double icon = b.r * 1.05;
        if (b.action == "attack") {
            if (const Item* w = sim.equipped(EquipSlot::Weapon)) drawSpr(spr_.icon(w->id), b.x - icon / 2, b.y - icon / 2, icon);
            else shadowText("Hit", b.x, b.y + b.r * 0.2, pal::ltText, b.r * 0.5, 1, Align::Center);
        } else if (b.action == "shoot") {
            g_.setAlpha(sim.hasItem("bow") ? 1 : 0.3);
            drawSpr(spr_.icon("bow"), b.x - icon / 2, b.y - icon / 2, icon);
            g_.setAlpha(1);
            if (sim.hasItem("bow")) shadowText(std::to_string(sim.countItem("arrows")), b.x + b.r * 0.55, b.y + b.r * 0.8, pal::ltText, std::max(10.0, b.r * 0.42), 2, Align::Center);
        } else if (b.action == "dodge") shadowText("Roll", b.x, b.y + b.r * 0.2, pal::ltText, std::max(10.0, b.r * 0.5), 1, Align::Center);
        else shadowText(lit ? sim.focus.label : "Use", b.x, b.y + b.r * 0.2, pal::ltGold, std::max(10.0, b.r * (lit && sim.focus.label.size() > 5 ? 0.36 : 0.5)), 1, Align::Center);
    }

    // menu buttons
    const double fs = std::max(11.0, css(MENU_H) * 0.42);
    for (const auto& m : touchMenu_) {
        g_.setAlpha(0.9);
        button(m.x, m.y, m.w, m.h, m.label, false, fs);
        g_.setAlpha(1);
        if (m.action == "skills" && sim.skillPoints() > 0)   // unspent points: a gold dot on the button
            box(m.x + m.w - css(8), m.y + css(3), css(5), css(5), Color(255, 210, 120), Color(46, 28, 14), 1);
    }
}

}   // namespace hc
