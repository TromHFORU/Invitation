"use strict";

const CONFIG = {
    hostEmail: "romanthapa074@gmail.com",
    accessKey: "ef1d2207-a492-4e37-bf03-b4ea3d4ac246",
    formEndpoint: "https://api.web3forms.com/submit",
    siteName: "Wedding of Rakshya & Paul",
    weddingDate: new Date(2027, 0, 15),
    navRevealDelay: 300
};

const MS_PER_DAY = 24 * 60 * 60 * 1000;

const MESSAGES = {
    en: {
        sending: "Sending…",
        attendingYes: "Yes, I will be there",
        attendingNo: "Sorry, I can't make it",
        successYes: (name) => `Thank you, ${name}! Your RSVP has been received. We can't wait to celebrate with you!`,
        successNo: (name) => `Thank you for letting us know, ${name}. You will be missed!`,
        fallbackPrefix: "Could not send automatically. ",
        fallbackLink: "Click here to send via email",
        mailtoName: "Name",
        mailtoAttending: "Attending",
        mailtoAdults: "Adults (18+)",
        mailtoChildren: "Children (0-17)",
        mailtoMeal: "Meal Preference",
        daysLeft: (n) => `${n} days to go`,
        oneDayLeft: "1 day to go",
        today: "Today is the day!",
        after: "Happily Ever After!"
    },
    de: {
        sending: "Wird gesendet…",
        attendingYes: "Ja, ich bin dabei",
        attendingNo: "Schade, ich kann leider nicht",
        successYes: (name) => `Danke, ${name}! Deine Zusage ist angekommen. Wir freuen uns riesig darauf, mit dir zu feiern!`,
        successNo: (name) => `Danke für deine Rückmeldung, ${name}. Du wirst vermisst!`,
        fallbackPrefix: "Automatisches Senden fehlgeschlagen. ",
        fallbackLink: "Hier klicken, um per E-Mail zu senden",
        mailtoName: "Name",
        mailtoAttending: "Teilnahme",
        mailtoAdults: "Erwachsene (18+)",
        mailtoChildren: "Kinder (0-17)",
        mailtoMeal: "Essenswunsch",
        daysLeft: (n) => `Noch ${n} Tage`,
        oneDayLeft: "Noch 1 Tag",
        today: "Heute ist der große Tag!",
        after: "Und sie lebten glücklich bis ans Ende!"
    }
};

/* Messages for the language currently set on <html> */
const getMessages = () => MESSAGES[document.documentElement.lang] || MESSAGES.en;

document.addEventListener("DOMContentLoaded", () => {
    initSideNavigation();
    initRsvpForm();
    initCountdown();
});

function initSideNavigation() {
    const sideNav = document.querySelector(".side-nav");
    const sections = document.querySelectorAll("section[id]");
    if (!sideNav || !sections.length) return;

    const navLinks = sideNav.querySelectorAll("a");
    let ticking = false;
    let revealTimer = null;

    const update = () => {
        const activationPoint = window.innerHeight * 0.35;
        let current = sections[0];
        sections.forEach((section) => {
            if (section.getBoundingClientRect().top <= activationPoint) current = section;
        });

        if (current.id === "intro") {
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
        if (ticking) return;
        ticking = true;
        requestAnimationFrame(update);
    };

    window.addEventListener("scroll", requestUpdate, { passive: true });
    window.addEventListener("resize", requestUpdate);
    update();
}

function initRsvpForm() {
    const form = document.querySelector("#rsvp-form");
    const details = document.querySelector("#attending-details");
    const feedback = document.querySelector("#rsvp-feedback");
    if (!form || !details || !feedback) return;

    const nameInput = form.querySelector("#guest-name");
    const adultInput = form.querySelector("#adult-guests");
    const childInput = form.querySelector("#child-guests");
    const mealSelect = form.querySelector("#meal-preference");
    const submitBtn = form.querySelector(".rsvp-submit");
    const radios = form.querySelectorAll('input[name="attending"]');
    const yesRadio = form.querySelector('input[value="yes"]');

    /* Disabled fields are skipped by validation, so hidden values can't block submit */
    const setAttending = (isAttending) => {
        details.classList.toggle("hidden", !isAttending);
        [adultInput, childInput, mealSelect].forEach((el) => (el.disabled = !isAttending));
        adultInput.required = mealSelect.required = isAttending;
    };

    const showFeedback = (message, state) => {
        feedback.className = `rsvp-feedback is-${state}`;
        feedback.textContent = message;
    };

    const showMailtoFallback = (subject, body) => {
        const msg = getMessages();
        const link = document.createElement("a");
        link.href = `mailto:${CONFIG.hostEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
        link.textContent = msg.fallbackLink;
        showFeedback(msg.fallbackPrefix, "error");
        feedback.append(link, ".");
    };

    radios.forEach((radio) =>
        radio.addEventListener("change", () => setAttending(radio.value === "yes"))
    );
    setAttending(yesRadio.checked);

    form.addEventListener("submit", async (event) => {
        event.preventDefault();

        const msg = getMessages();
        const guestName = nameInput.value.trim();
        const isAttending = yesRadio.checked;
        const adults = isAttending ? adultInput.value : "0";
        const children = isAttending ? childInput.value || "0" : "0";
        const meal = isAttending ? mealSelect.options[mealSelect.selectedIndex].text : "N/A";
        const attending = isAttending ? msg.attendingYes : msg.attendingNo;
        const subject = `Wedding RSVP: ${guestName} (${isAttending ? "Attending" : "Not Attending"})`;

        const originalLabel = submitBtn.textContent;
        submitBtn.disabled = true;
        submitBtn.textContent = msg.sending;
        showFeedback("", "pending");

        try {
            const response = await fetch(CONFIG.formEndpoint, {
                method: "POST",
                headers: { "Content-Type": "application/json", Accept: "application/json" },
                body: JSON.stringify({
                    access_key: CONFIG.accessKey,
                    subject,
                    from_name: `${CONFIG.siteName} RSVP`,
                    name: guestName,
                    attending,
                    adult_guests: adults,
                    child_guests: children,
                    meal_preference: meal
                })
            });

            const result = await response.json();
            if (!result.success) throw new Error(result.message || "Submission failed");

            showFeedback((isAttending ? msg.successYes : msg.successNo)(guestName), "success");
            form.reset();
            setAttending(false);
        } catch {
            showMailtoFallback(
                subject,
                [
                    `${msg.mailtoName}: ${guestName}`,
                    `${msg.mailtoAttending}: ${attending}`,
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

function initCountdown() {
    const countdown = document.querySelector(".countdown");
    if (!countdown) return;

    const render = () => {
        const msg = getMessages();
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const daysLeft = Math.round((CONFIG.weddingDate - today) / MS_PER_DAY);

        if (daysLeft > 1) countdown.textContent = msg.daysLeft(daysLeft);
        else if (daysLeft === 1) countdown.textContent = msg.oneDayLeft;
        else if (daysLeft === 0) countdown.textContent = msg.today;
        else countdown.textContent = msg.after;
    };

    render();
    document.addEventListener("langchange", render);
    setInterval(render, 60 * 60 * 1000);
}