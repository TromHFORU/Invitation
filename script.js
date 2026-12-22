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
        yes: "Yes",
        no: "No",
        pickGuest: "Please select Adult, Child or both.",
        mailtoBringing: "Bringing partner/family",
        guestName: "Guest name",
        mailtoGuestNames: "Guest names",
        mailtoRemarks: "Remarks",
        mailtoAllergies: "Allergies/dietary restrictions",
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
        yes: "Ja",
        no: "Nein",
        pickGuest: "Bitte Erwachsene(r), Kind oder beides auswählen.",
        mailtoBringing: "Begleitung/Familie",
        guestName: "Name des Gastes",
        mailtoGuestNames: "Namen der Gäste",
        mailtoRemarks: "Anmerkungen",
        mailtoAllergies: "Allergien/Ernährungseinschränkungen",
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
    const feedback = document.querySelector("#rsvp-feedback");
    if (!form || !feedback) return;

    const $ = (selector) => form.querySelector(selector);
    const nameInput = $("#guest-name");
    const submitBtn = $(".rsvp-submit");
    const attendingYes = $('input[name="attending"][value="yes"]');
    const bringingYes = $('input[name="bringing"][value="yes"]');
    const bringingRadios = form.querySelectorAll('input[name="bringing"]');
    const adultBox = $("#guest-adult");
    const childBox = $("#guest-child");
    const adultCount = $("#adult-count");
    const childCount = $("#child-count");
    const adultNames = $("#adult-names");
    const mealSelect = $("#meal-preference");
    const remarksInput = $("#remarks");
    const allergyYes = $('input[name="allergies"][value="yes"]');
    const allergyRadios = form.querySelectorAll('input[name="allergies"]');
    const allergyText = $("#allergy-text");

    const toggle = (selector, visible) => $(selector).classList.toggle("hidden", !visible);

    /* One required name field per additional guest, kept in step with the number entered */
    const renderNames = (visible) => {
        const msg = getMessages();
        const count = visible ? Math.min(10, Math.max(0, parseInt(adultCount.value, 10) || 0)) : 0;

        while (adultNames.children.length > count) adultNames.lastElementChild.remove();
        while (adultNames.children.length < count) {
            const n = adultNames.children.length + 1;
            const row = document.createElement("div");
            row.className = "form-group";
            row.innerHTML = `<label for="adult-name-${n}"></label><input type="text" id="adult-name-${n}" name="guest_name_${n}" maxlength="80" autocomplete="off" required>`;
            adultNames.append(row);
        }
        [...adultNames.children].forEach((row, i) => {
            row.querySelector("label").textContent = `${msg.guestName} ${i + 1}`;
        });
    };

    /* Show only the relevant questions. Hidden fields are disabled so they never block submit. */
    const sync = () => {
        const attending = attendingYes.checked;
        const bringing = attending && bringingYes.checked;
        const hasAdult = bringing && adultBox.checked;
        const hasChild = bringing && childBox.checked;
        const hasAllergy = attending && allergyYes.checked;

        toggle("#attending-details", attending);
        toggle("#bringing-details", bringing);
        toggle("#adult-group", hasAdult);
        toggle("#child-group", hasChild);
        toggle("#allergy-details", hasAllergy);

        allergyRadios.forEach((radio) => {
            radio.disabled = !attending;
            radio.required = attending;
        });
        allergyText.disabled = !hasAllergy;
        allergyText.required = hasAllergy;
        bringingRadios.forEach((radio) => {
            radio.disabled = !attending;
            radio.required = attending;
        });
        mealSelect.disabled = !attending;
        mealSelect.required = attending;
        adultBox.disabled = childBox.disabled = !bringing;
        adultCount.required = hasAdult;
        adultCount.disabled = !hasAdult;
        childCount.disabled = !hasChild;
        childCount.required = hasChild;
        renderNames(hasAdult);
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

    form.addEventListener("change", sync);
    adultCount.addEventListener("input", sync);
    document.addEventListener("langchange", sync);
    sync();

    form.addEventListener("submit", async (event) => {
        event.preventDefault();

        const msg = getMessages();
        const guestName = nameInput.value.trim();
        const isAttending = attendingYes.checked;
        const isBringing = isAttending && bringingYes.checked;
        const hasAdult = isBringing && adultBox.checked;
        const hasChild = isBringing && childBox.checked;

        if (isBringing && !hasAdult && !hasChild) {
            showFeedback(msg.pickGuest, "error");
            return;
        }

        /* The guest counts themselves, plus an adult companion if selected */
        const extraAdults = hasAdult ? parseInt(adultCount.value, 10) : 0;
        const adults = isAttending ? String(1 + extraAdults) : "0";
        const children = hasChild ? String(parseInt(childCount.value, 10)) : "0";
        const names = hasAdult
            ? [...adultNames.querySelectorAll("input")].map((input) => input.value.trim()).join(", ")
            : "N/A";
        const bringing = isAttending ? (isBringing ? msg.yes : msg.no) : "N/A";
        const meal = isAttending ? mealSelect.options[mealSelect.selectedIndex].text : "N/A";
        const attending = isAttending ? msg.attendingYes : msg.attendingNo;
        const remarks = remarksInput.value.trim() || "-";
        const allergies = !isAttending ? "N/A" : allergyYes.checked ? allergyText.value.trim() : msg.no;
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
                    bringing_partner_or_family: bringing,
                    adult_guests: adults,
                    child_guests: children,
                    guest_names: names,
                    meal_preference: meal,
                    food_allergies_restrictions: allergies,
                    remarks
                })
            });

            const result = await response.json();
            if (!result.success) throw new Error(result.message || "Submission failed");

            showFeedback((isAttending ? msg.successYes : msg.successNo)(guestName), "success");
            form.reset();
            sync();
        } catch {
            showMailtoFallback(
                subject,
                [
                    `${msg.mailtoName}: ${guestName}`,
                    `${msg.mailtoAttending}: ${attending}`,
                    `${msg.mailtoBringing}: ${bringing}`,
                    `${msg.mailtoAdults}: ${adults}`,
                    `${msg.mailtoChildren}: ${children}`,
                    `${msg.mailtoGuestNames}: ${names}`,
                    `${msg.mailtoMeal}: ${meal}`,
                    `${msg.mailtoAllergies}: ${allergies}`,
                    `${msg.mailtoRemarks}: ${remarks}`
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