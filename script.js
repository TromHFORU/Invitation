"use strict";

const CONFIG = {
    hostEmail: "romanthapa074@gmail.com",
    accessKey: "a953da46-db2b-47b3-9e85-d3008883c9d4",
    formEndpoint: "https://api.web3forms.com/submit",
    siteName: "Wedding of Rakshya & Paul",
    weddingDate: new Date(2027, 0, 15),
    navRevealDelay: 300
};

const MS_PER_DAY = 1000 * 60 * 60 * 24;

const JS_MESSAGES = {
    en: {
        sending: "Sending…",
        attendingYes: "Yes, I will be there",
        attendingNo: "Sorry, I can't make it",
        rsvpSuccessYes: (name) => `Thank you, ${name}! Your RSVP has been received. We can't wait to celebrate with you!`,
        rsvpSuccessNo: (name) => `Thank you for letting us know, ${name}. You will be missed!`,
        fallbackPrefix: "Could not send automatically. ",
        fallbackLink: "Click here to send via email",
        mailtoName: "Name",
        mailtoAttending: "Attending",
        mailtoAdults: "Adults (18+)",
        mailtoChildren: "Children (0-17)",
        mailtoMeal: "Meal Preference",
        copied: "Copied to clipboard!",
        copyFailed: "Unable to copy automatically.",
        daysLeft: (n) => `${n} days to go`,
        oneDayLeft: "1 day to go",
        today: "Today is the day!",
        after: "Happily Ever After!"
    },
    de: {
        sending: "Wird gesendet…",
        attendingYes: "Ja, ich bin dabei",
        attendingNo: "Schade, ich kann leider nicht",
        rsvpSuccessYes: (name) => `Danke, ${name}! Deine Zusage ist angekommen. Wir freuen uns riesig darauf, mit dir zu feiern!`,
        rsvpSuccessNo: (name) => `Danke für deine Rückmeldung, ${name}. Du wirst vermisst!`,
        fallbackPrefix: "Automatisches Senden fehlgeschlagen. ",
        fallbackLink: "Hier klicken, um per E-Mail zu senden",
        mailtoName: "Name",
        mailtoAttending: "Teilnahme",
        mailtoAdults: "Erwachsene (18+)",
        mailtoChildren: "Kinder (0-17)",
        mailtoMeal: "Essenswunsch",
        copied: "In die Zwischenablage kopiert!",
        copyFailed: "Automatisches Kopieren nicht möglich.",
        daysLeft: (n) => `Noch ${n} Tage`,
        oneDayLeft: "Noch 1 Tag",
        today: "Heute ist der große Tag!",
        after: "Und sie lebten glücklich bis ans Ende!"
    }
};

function t() {
    let saved = null;
    try {
        saved = localStorage.getItem("siteLang");
    } catch (e) {
        /* storage blocked (private mode): fall back to the page language */
    }

    const lang = document.documentElement.lang || saved || "en";
    return JS_MESSAGES[lang.toLowerCase().startsWith("de") ? "de" : "en"];
}

document.addEventListener("DOMContentLoaded", () => {
    initSideNavigation();
    initRsvpForm();
    initGiftCopyButton();
    initCountdown();
});

function initSideNavigation() {
    const sideNav = document.querySelector(".side-nav");
    const sections = document.querySelectorAll("section[id]");
    const navLinks = document.querySelectorAll(".side-nav a");
    if (!sideNav || !sections.length) return;

    let ticking = false;
    let revealTimer = null;

    const update = () => {
        const activationPoint = window.innerHeight * 0.35;
        let current = sections[0];
        sections.forEach((s) => {
            if (s.getBoundingClientRect().top <= activationPoint) current = s;
        });

        const showNav = current.id !== "intro";
        if (!showNav) {
            clearTimeout(revealTimer);
            revealTimer = null;
            sideNav.classList.remove("show");
        } else if (!sideNav.classList.contains("show") && revealTimer === null) {
            revealTimer = setTimeout(() => {
                sideNav.classList.add("show");
                revealTimer = null;
            }, CONFIG.navRevealDelay);
        }

        navLinks.forEach((link) => {
            const active = link.getAttribute("href") === `#${current.id}`;
            link.classList.toggle("active", active);
            if (active) link.setAttribute("aria-current", "location");
            else link.removeAttribute("aria-current");
        });

        ticking = false;
    };

    const requestUpdate = () => {
        if (!ticking) {
            ticking = true;
            requestAnimationFrame(update);
        }
    };

    window.addEventListener("scroll", requestUpdate, { passive: true });
    window.addEventListener("resize", requestUpdate);
    update();
}

function initRsvpForm() {
    const form = document.querySelector("#rsvp-form");
    const details = document.querySelector("#attending-details");
    if (!form || !details) return;

    const nameInput = form.querySelector("#guest-name");
    const adultInput = form.querySelector("#adult-guests");
    const childInput = form.querySelector("#child-guests");
    const mealSelect = form.querySelector("#meal-preference");
    const submitBtn = form.querySelector(".rsvp-submit");
    const feedback = document.querySelector("#rsvp-feedback");
    const radios = form.querySelectorAll('input[name="attending"]');

    const setAttending = (isAttending) => {
        details.classList.toggle("hidden", !isAttending);
        adultInput.required = isAttending;
        mealSelect.required = isAttending;
    };

    radios.forEach((radio) => {
        radio.addEventListener("change", (e) => setAttending(e.target.value === "yes"));
    });

    const showFeedback = (message, state) => {
        feedback.className = `rsvp-feedback is-${state}`;
        feedback.textContent = message;
    };

    const showMailtoFallback = (subject, body) => {
        const msg = t();
        const link = document.createElement("a");
        link.href = `mailto:${CONFIG.hostEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
        link.textContent = msg.fallbackLink;
        feedback.className = "rsvp-feedback is-error";
        feedback.textContent = msg.fallbackPrefix;
        feedback.append(link, ".");
    };

    form.addEventListener("submit", async (event) => {
        event.preventDefault();
        const msg = t();
        const guestName = nameInput.value.trim();
        const isAttending = form.querySelector('input[name="attending"]:checked')?.value === "yes";

        const adults = isAttending ? adultInput.value : "0";
        const children = isAttending ? childInput.value : "0";
        const meal = isAttending ? mealSelect.options[mealSelect.selectedIndex].text : "N/A";
        const attendingLabel = isAttending ? msg.attendingYes : msg.attendingNo;
        const subject = `Wedding RSVP: ${guestName} (${isAttending ? "Attending" : "Not Attending"})`;

        const originalLabel = submitBtn.textContent;
        submitBtn.disabled = true;
        submitBtn.textContent = msg.sending;
        feedback.className = "rsvp-feedback";
        feedback.textContent = "";

        try {
            const response = await fetch(CONFIG.formEndpoint, {
                method: "POST",
                headers: { "Content-Type": "application/json", Accept: "application/json" },
                body: JSON.stringify({
                    access_key: CONFIG.accessKey,
                    subject,
                    from_name: `${CONFIG.siteName} RSVP`,
                    name: guestName,
                    attending: attendingLabel,
                    adult_guests: adults,
                    child_guests: children,
                    meal_preference: meal
                })
            });

            const result = await response.json();
            if (!result.success) throw new Error(result.message || "Submission failed");

            showFeedback(
                isAttending ? msg.rsvpSuccessYes(guestName) : msg.rsvpSuccessNo(guestName),
                "success"
            );
            form.reset();
            setAttending(false);
        } catch {
            showMailtoFallback(
                subject,
                [
                    `${msg.mailtoName}: ${guestName}`,
                    `${msg.mailtoAttending}: ${attendingLabel}`,
                    `${msg.mailtoAdults}: ${adults}`,
                    `${msg.mailtoChildren}: ${children}`,
                    `${msg.mailtoMeal}: ${meal}`
                ].join("\n")
            );
        } finally {
            submitBtn.disabled = false;
            submitBtn.textContent = originalLabel;
        }
    });
}

function initGiftCopyButton() {
    const copyBtn = document.querySelector(".copy-gift-btn");
    const copyFeedback = document.querySelector("#copy-feedback");
    if (!copyBtn || !copyFeedback) return;

    copyBtn.addEventListener("click", async () => {
        const msg = t();
        const text = document.getElementById(copyBtn.dataset.copyTarget)?.textContent.trim();
        if (!text) return;

        try {
            await navigator.clipboard.writeText(text);
            copyFeedback.textContent = msg.copied;
        } catch {
            copyFeedback.textContent = msg.copyFailed;
        }

        setTimeout(() => { copyFeedback.textContent = ""; }, 2500);
    });
}

function initCountdown() {
    const countdown = document.querySelector(".countdown");
    if (!countdown) return;

    const render = () => {
        const msg = t();
        const now = new Date();
        const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const daysLeft = Math.round((CONFIG.weddingDate - today) / MS_PER_DAY);

        if (daysLeft > 1) countdown.textContent = msg.daysLeft(daysLeft);
        else if (daysLeft === 1) countdown.textContent = msg.oneDayLeft;
        else if (daysLeft === 0) countdown.textContent = msg.today;
        else countdown.textContent = msg.after;
    };

    render();
    document.addEventListener("langchange", render);
    setInterval(render, 1000 * 60 * 60);
}
