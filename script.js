"use strict";

const CONFIG = {
    hostEmail: "paulrakshyawedding@gmail.com",
    accessKey: "97927064-dea1-4968-bcf2-23a925a5202f",
    formEndpoint: "https://api.web3forms.com/submit",
    siteName: "Wedding of Rakshya & Paul",
    weddingDate: new Date(2027, 0, 15),
    navRevealDelay: 300,
    maxGuests: 4
};

const MS_PER_DAY = 24 * 60 * 60 * 1000;

const MESSAGES = {
    en: {
        sending: "Sending…",
        subject: (name, attending) => `Wedding RSVP: ${name} (${attending ? "Attending" : "Not Attending"})`,
        fieldNames: {},
        yes: "Yes",
        no: "No",
        pickGuest: "Please select Adult, Child or both.",
        maxAdults: "You can't bring more than 4 additional adults.",
        maxChildren: "You can't bring more than 4 children.",
        invalidCount: "Please enter a valid guest count.",
        guestName: "Guest name",
        childAge: "Age of child",
        childAgeLabel: "Child",
        attendingYes: "Yes, I will be there",
        attendingNo: "Sorry, I can't make it",
        successYes: name => `Thank you, ${name}! Your RSVP has been received. We can't wait to celebrate with you!`,
        successNo: name => `Thank you for letting us know, ${name}. You will be missed!`,
        fallbackPrefix: "Could not send automatically. ",
        fallbackLink: "Click here to send via email",
        mailtoName: "Name",
        mailtoAttending: "Attending",
        mailtoBringing: "Bringing partner/family",
        mailtoAdults: "Adults (18+)",
        mailtoChildren: "Children (0-17)",
        mailtoGuestNames: "Guest names",
        mailtoChildAges: "Children's ages",
        mailtoAllergies: "Allergies/dietary restrictions",
        mailtoRemarks: "Remarks",
        daysLeft: n => `${n} days to go`,
        oneDayLeft: "1 day to go",
        today: "Today is the day!",
        after: "Happily Ever After!"
    },
    de: {
        sending: "Wird gesendet…",
        subject: (name, attending) => `Hochzeits-Zusage: ${name} (${attending ? "Kommt" : "Kommt nicht"})`,
        fieldNames: {
            attending: "Teilnahme",
            bringing_partner_or_family: "Begleitung_oder_Familie",
            adult_guests: "Erwachsene",
            child_guests: "Kinder",
            guest_names: "Namen_der_Gäste",
            child_ages: "Alter_der_Kinder",
            food_allergies_restrictions: "Allergien_und_Ernährung",
            remarks: "Anmerkungen"
        },
        yes: "Ja",
        no: "Nein",
        pickGuest: "Bitte Erwachsene(r), Kind oder beides auswählen.",
        maxAdults: "Du kannst nicht mehr als 4 zusätzliche Erwachsene mitbringen.",
        maxChildren: "Du kannst nicht mehr als 4 Kinder mitbringen.",
        invalidCount: "Bitte gib eine gültige Anzahl an Gästen ein.",
        guestName: "Name des Gastes",
        childAge: "Alter des Kindes",
        childAgeLabel: "Kind",
        attendingYes: "Ja, ich bin dabei",
        attendingNo: "Schade, ich kann leider nicht",
        successYes: name => `Danke, ${name}! Deine Zusage ist angekommen. Wir freuen uns riesig darauf, mit dir zu feiern!`,
        successNo: name => `Danke für deine Rückmeldung, ${name}. Du wirst vermisst!`,
        fallbackPrefix: "Automatisches Senden fehlgeschlagen. ",
        fallbackLink: "Hier klicken, um per E-Mail zu senden",
        mailtoName: "Name",
        mailtoAttending: "Teilnahme",
        mailtoBringing: "Begleitung/Familie",
        mailtoAdults: "Erwachsene (18+)",
        mailtoChildren: "Kinder (0-17)",
        mailtoGuestNames: "Namen der Gäste",
        mailtoChildAges: "Alter der Kinder",
        mailtoAllergies: "Allergien/Ernährungseinschränkungen",
        mailtoRemarks: "Anmerkungen",
        daysLeft: n => `Noch ${n} Tage`,
        oneDayLeft: "Noch 1 Tag",
        today: "Heute ist der große Tag!",
        after: "Und sie lebten glücklich bis ans Ende!"
    }
};

const getMessages = () => MESSAGES[document.documentElement.lang] || MESSAGES.en;

document.addEventListener("DOMContentLoaded", () => {
    initSideNavigation();
    initRsvpForm();
    initCountdown();
});

/* ---------- Side navigation ---------- */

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

        sections.forEach(section => {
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

        navLinks.forEach(link => {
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

/* ---------- RSVP form ---------- */

function initRsvpForm() {
    const form = document.querySelector("#rsvp-form");
    // The message box must be outside the form, which is hidden after sending
    const feedback = document.querySelector(".rsvp-card > #rsvp-feedback");
    if (!form || !feedback) {
        console.error("RSVP form or message box is missing.");
        return;
    }

    const $ = selector => form.querySelector(selector);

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
    const childAges = $("#child-ages");
    const allergyYes = $('input[name="allergies"][value="yes"]');
    const allergyRadios = form.querySelectorAll('input[name="allergies"]');
    const allergyText = $("#allergy-text");
    const remarksInput = $("#remarks");

    const toggle = (selector, visible) => $(selector)?.classList.toggle("hidden", !visible);

    const showFeedback = (message, state) => {
        feedback.className = `rsvp-feedback is-${state}`;
        feedback.textContent = message;
        if (!message) return;
        // After success, show the whole section from its heading
        if (state === "success") form.closest("section").scrollIntoView();
        else feedback.scrollIntoView({ block: "nearest" });
    };

    const clampCount = input =>
        Math.min(CONFIG.maxGuests, Math.max(0, parseInt(input.value, 10) || 0));

    // Adds or removes rows so typed values survive count and language changes
    const renderFields = (container, count, prefix, configure, labelText) => {
        while (container.children.length > count) container.lastElementChild.remove();

        while (container.children.length < count) {
            const n = container.children.length + 1;
            const row = document.createElement("div");
            const label = document.createElement("label");
            const input = document.createElement("input");

            row.className = "form-group";
            input.id = `${prefix}-${n}`;
            input.name = `${prefix.replace("-", "_")}_${n}`;
            input.required = true;
            label.htmlFor = input.id;
            configure(input);

            row.append(label, input);
            container.append(row);
        }

        [...container.children].forEach((row, i) => {
            row.querySelector("label").textContent = labelText(i + 1);
        });
    };

    const sync = () => {
        const msg = getMessages();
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

        [...bringingRadios, ...allergyRadios].forEach(radio => {
            radio.disabled = !attending;
            radio.required = attending;
        });

        allergyText.disabled = !hasAllergy;
        allergyText.required = hasAllergy;
        adultBox.disabled = childBox.disabled = !bringing;
        adultCount.disabled = !hasAdult;
        adultCount.required = hasAdult;
        childCount.disabled = !hasChild;
        childCount.required = hasChild;

        renderFields(adultNames, hasAdult ? clampCount(adultCount) : 0, "guest-name-extra", input => {
            input.type = "text";
            input.name = input.id.replace("guest-name-extra-", "guest_name_");
            input.maxLength = 80;
            input.autocomplete = "off";
        }, n => `${msg.guestName} ${n}`);

        renderFields(childAges, hasChild ? clampCount(childCount) : 0, "child-age", input => {
            Object.assign(input, { type: "number", min: "0", max: "17", step: "1", inputMode: "numeric", placeholder: "0–17" });
        }, n => `${msg.childAge} ${n} (${msg.childAgeLabel})`);

        if (hasAdult && Number(adultCount.value) > CONFIG.maxGuests) {
            showFeedback(msg.maxAdults, "error");
        } else if (hasChild && Number(childCount.value) > CONFIG.maxGuests) {
            showFeedback(msg.maxChildren, "error");
        } else if (feedback.classList.contains("is-error")) {
            showFeedback("", "pending");
        }
    };

    form.addEventListener("change", sync);
    adultCount.addEventListener("input", sync);
    childCount.addEventListener("input", sync);
    // Set after a successful send, so the thank-you can be re-translated
    let sentReply = null;

    document.addEventListener("langchange", () => {
        sync();
        if (sentReply) {
            const { guestName, isAttending } = sentReply;
            const msg = getMessages();
            feedback.textContent = (isAttending ? msg.successYes : msg.successNo)(guestName);
        }
    });
    sync();

    form.addEventListener("submit", async event => {
        event.preventDefault();

        const msg = getMessages();
        const guestName = nameInput.value.trim();

        if (!guestName) {
            nameInput.value = "";
            nameInput.reportValidity();
            return;
        }

        const isAttending = attendingYes.checked;
        const isBringing = isAttending && bringingYes.checked;
        const hasAdult = isBringing && adultBox.checked;
        const hasChild = isBringing && childBox.checked;

        if (isBringing && !hasAdult && !hasChild) {
            showFeedback(msg.pickGuest, "error");
            return;
        }

        const isValid = input => {
            const n = Number(input.value);
            return Number.isInteger(n) && n >= 1 && n <= CONFIG.maxGuests;
        };

        if ((hasAdult && !isValid(adultCount)) || (hasChild && !isValid(childCount))) {
            showFeedback(msg.invalidCount, "error");
            return;
        }

        const values = container =>
            [...container.querySelectorAll("input")].map(input => input.value.trim()).join(", ");

        const data = {
            name: guestName,
            attending: isAttending ? msg.attendingYes : msg.attendingNo,
            bringing_partner_or_family: !isAttending ? "-" : isBringing ? msg.yes : msg.no,
            adult_guests: String(isAttending ? 1 + (hasAdult ? clampCount(adultCount) : 0) : 0),
            child_guests: String(hasChild ? clampCount(childCount) : 0),
            guest_names: hasAdult ? values(adultNames) : "-",
            child_ages: hasChild ? values(childAges) : "-",
            food_allergies_restrictions: !isAttending ? "-" : allergyYes.checked ? allergyText.value.trim() : msg.no,
            remarks: remarksInput.value.trim() || "-"
        };

        const subject = msg.subject(guestName, isAttending);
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
                    ...Object.fromEntries(
                        Object.entries(data).map(([key, value]) => [msg.fieldNames[key] || key, value])
                    )
                })
            });

            const result = await response.json();
            if (!response.ok || !result.success) throw new Error(result.message || "Submission failed");

            form.hidden = true;
            sentReply = { guestName, isAttending };
            showFeedback((isAttending ? msg.successYes : msg.successNo)(guestName), "success");
        } catch (error) {
            console.error("RSVP submission error:", error);

            const labels = [
                "mailtoName", "mailtoAttending", "mailtoBringing", "mailtoAdults", "mailtoChildren",
                "mailtoGuestNames", "mailtoChildAges", "mailtoAllergies", "mailtoRemarks"
            ];
            const body = Object.values(data).map((value, i) => `${msg[labels[i]]}: ${value}`).join("\n");

            const link = document.createElement("a");
            link.href = `mailto:${CONFIG.hostEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
            link.textContent = msg.fallbackLink;

            showFeedback(msg.fallbackPrefix, "error");
            feedback.append(link, ".");
        } finally {
            submitBtn.disabled = false;
            submitBtn.textContent = originalLabel;
        }
    });
}

/* ---------- Countdown ---------- */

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