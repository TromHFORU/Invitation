
"use strict";

const CONFIG = {
    hostEmail: "romanthapa074@gmail.com",
    accessKey: "ef1d2207-a492-4e37-bf03-b4ea3d4ac246",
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
        yes: "Yes",
        no: "No",

        pickGuest: "Please select Adult, Child or both.",

        maxAdults: "You can't bring more than 4 additional adults.",
        maxChildren: "You can't bring more than 4 children.",

        guestName: "Guest name",
        childAge: "Age of child",
        childAgeLabel: "Child",

        mailtoGuestNames: "Guest names",
        mailtoChildAges: "Children's ages",
        mailtoRemarks: "Remarks",
        mailtoAllergies: "Allergies/dietary restrictions",
        mailtoBringing: "Bringing partner/family",

        attendingYes: "Yes, I will be there",
        attendingNo: "Sorry, I can't make it",

        successYes: name =>
            `Thank you, ${name}! Your RSVP has been received. We can't wait to celebrate with you!`,

        successNo: name =>
            `Thank you for letting us know, ${name}. You will be missed!`,

        fallbackPrefix: "Could not send automatically. ",
        fallbackLink: "Click here to send via email",

        mailtoName: "Name",
        mailtoAttending: "Attending",
        mailtoAdults: "Adults (18+)",
        mailtoChildren: "Children (0-17)",

        daysLeft: n => `${n} days to go`,
        oneDayLeft: "1 day to go",
        today: "Today is the day!",
        after: "Happily Ever After!"
    },

    de: {
        sending: "Wird gesendet…",
        yes: "Ja",
        no: "Nein",

        pickGuest: "Bitte Erwachsene(r), Kind oder beides auswählen.",

        maxAdults: "Du kannst nicht mehr als 4 zusätzliche Erwachsene mitbringen.",
        maxChildren: "Du kannst nicht mehr als 4 Kinder mitbringen.",

        guestName: "Name des Gastes",
        childAge: "Alter des Kindes",
        childAgeLabel: "Kind",

        mailtoGuestNames: "Namen der Gäste",
        mailtoChildAges: "Alter der Kinder",
        mailtoRemarks: "Anmerkungen",
        mailtoAllergies: "Allergien/Ernährungseinschränkungen",
        mailtoBringing: "Begleitung/Familie",

        attendingYes: "Ja, ich bin dabei",
        attendingNo: "Schade, ich kann leider nicht",

        successYes: name =>
            `Danke, ${name}! Deine Zusage ist angekommen. Wir freuen uns riesig darauf, mit dir zu feiern!`,

        successNo: name =>
            `Danke für deine Rückmeldung, ${name}. Du wirst vermisst!`,

        fallbackPrefix: "Automatisches Senden fehlgeschlagen. ",
        fallbackLink: "Hier klicken, um per E-Mail zu senden",

        mailtoName: "Name",
        mailtoAttending: "Teilnahme",
        mailtoAdults: "Erwachsene (18+)",
        mailtoChildren: "Kinder (0-17)",

        daysLeft: n => `Noch ${n} Tage`,
        oneDayLeft: "Noch 1 Tag",
        today: "Heute ist der große Tag!",
        after: "Und sie lebten glücklich bis ans Ende!"
    }
};

const getMessages = () =>
    MESSAGES[document.documentElement.lang] || MESSAGES.en;


document.addEventListener("DOMContentLoaded", () => {
    initSideNavigation();
    initRsvpForm();
    initCountdown();
});


/* =====================================================
   SIDE NAVIGATION
===================================================== */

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
            if (section.getBoundingClientRect().top <= activationPoint) {
                current = section;
            }
        });

        if (current.id === "intro") {

            clearTimeout(revealTimer);
            revealTimer = null;

            sideNav.classList.remove("show");

        } else if (
            !sideNav.classList.contains("show") &&
            revealTimer === null
        ) {

            revealTimer = setTimeout(() => {
                sideNav.classList.add("show");
                revealTimer = null;
            }, CONFIG.navRevealDelay);
        }

        navLinks.forEach(link => {

            const active =
                link.getAttribute("href") === `#${current.id}`;

            link.classList.toggle("active", active);

            if (active) {
                link.setAttribute("aria-current", "location");
            } else {
                link.removeAttribute("aria-current");
            }
        });

        ticking = false;
    };

    const requestUpdate = () => {

        if (ticking) return;

        ticking = true;
        requestAnimationFrame(update);
    };

    window.addEventListener("scroll", requestUpdate, {
        passive: true
    });

    window.addEventListener("resize", requestUpdate);

    update();
}


/* =====================================================
   RSVP FORM
===================================================== */

function initRsvpForm() {

    const form = document.querySelector("#rsvp-form");
    const feedback = document.querySelector("#rsvp-feedback");

    if (!form || !feedback) return;

    const $ = selector => form.querySelector(selector);

    const nameInput = $("#guest-name");
    const submitBtn = $(".rsvp-submit");

    const attendingYes =
        $('input[name="attending"][value="yes"]');

    const bringingYes =
        $('input[name="bringing"][value="yes"]');

    const bringingRadios =
        form.querySelectorAll('input[name="bringing"]');

    const adultBox = $("#guest-adult");
    const childBox = $("#guest-child");

    const adultCount = $("#adult-count");
    const childCount = $("#child-count");

    const adultNames = $("#adult-names");
    const childAges = $("#child-ages");

    const allergyYes =
        $('input[name="allergies"][value="yes"]');

    const allergyRadios =
        form.querySelectorAll('input[name="allergies"]');

    const allergyText = $("#allergy-text");
    const remarksInput = $("#remarks");

    if (
        !nameInput ||
        !submitBtn ||
        !attendingYes ||
        !bringingYes ||
        !adultBox ||
        !childBox ||
        !adultCount ||
        !childCount ||
        !adultNames ||
        !childAges ||
        !allergyYes ||
        !allergyText ||
        !remarksInput
    ) {
        console.error("Some RSVP form elements are missing.");
        return;
    }


    /* -------------------------------------------------
       GUEST LIMITS
    ------------------------------------------------- */

    adultCount.min = "1";
    adultCount.max = String(CONFIG.maxGuests);

    childCount.min = "1";
    childCount.max = String(CONFIG.maxGuests);


    /* -------------------------------------------------
       SHOW / HIDE ELEMENTS
    ------------------------------------------------- */

    const toggle = (selector, visible) => {

        const element = $(selector);

        if (element) {
            element.classList.toggle("hidden", !visible);
        }
    };


    /* -------------------------------------------------
       FEEDBACK
    ------------------------------------------------- */

    let feedbackType = "";

    const showFeedback = (message, state) => {

        feedback.className = `rsvp-feedback is-${state}`;
        feedback.textContent = message;

        feedbackType = state;
    };


    /* -------------------------------------------------
       GUEST COUNT VALIDATION
    ------------------------------------------------- */

    const validateGuestCounts = (hasAdult, hasChild) => {

        const msg = getMessages();

        const adults = Number(adultCount.value);
        const children = Number(childCount.value);

        if (
            hasAdult &&
            adultCount.value !== "" &&
            adults > CONFIG.maxGuests
        ) {
            showFeedback(msg.maxAdults, "error");
            return false;
        }

        if (
            hasChild &&
            childCount.value !== "" &&
            children > CONFIG.maxGuests
        ) {
            showFeedback(msg.maxChildren, "error");
            return false;
        }

        return true;
    };


    /* -------------------------------------------------
       GENERATE ADULT NAME FIELDS
    ------------------------------------------------- */

    const renderNames = visible => {

        const msg = getMessages();

        const count = visible
            ? Math.min(
                CONFIG.maxGuests,
                Math.max(0, parseInt(adultCount.value, 10) || 0)
            )
            : 0;

        while (adultNames.children.length > count) {
            adultNames.lastElementChild.remove();
        }

        while (adultNames.children.length < count) {

            const n = adultNames.children.length + 1;

            const row = document.createElement("div");
            row.className = "form-group";

            const label = document.createElement("label");
            label.htmlFor = `adult-name-${n}`;

            const input = document.createElement("input");
            input.type = "text";
            input.id = `adult-name-${n}`;
            input.name = `guest_name_${n}`;
            input.maxLength = 80;
            input.autocomplete = "off";
            input.required = true;

            row.append(label, input);
            adultNames.append(row);
        }

        [...adultNames.children].forEach((row, i) => {

            row.querySelector("label").textContent =
                `${msg.guestName} ${i + 1}`;
        });
    };


    /* -------------------------------------------------
       GENERATE CHILD AGE FIELDS
    ------------------------------------------------- */

    const renderChildAges = visible => {

        const msg = getMessages();

        const count = visible
            ? Math.min(
                CONFIG.maxGuests,
                Math.max(0, parseInt(childCount.value, 10) || 0)
            )
            : 0;

        while (childAges.children.length > count) {
            childAges.lastElementChild.remove();
        }

        while (childAges.children.length < count) {

            const n = childAges.children.length + 1;

            const row = document.createElement("div");
            row.className = "form-group";

            const label = document.createElement("label");
            label.htmlFor = `child-age-${n}`;

            const input = document.createElement("input");
            input.type = "number";
            input.id = `child-age-${n}`;
            input.name = `child_age_${n}`;
            input.min = "0";
            input.max = "17";
            input.step = "1";
            input.inputMode = "numeric";
            input.placeholder = "0–17";
            input.required = true;

            row.append(label, input);
            childAges.append(row);
        }

        [...childAges.children].forEach((row, i) => {

            row.querySelector("label").textContent =
                `${msg.childAge} ${i + 1} (${msg.childAgeLabel})`;
        });
    };


    /* -------------------------------------------------
       SHOW / HIDE CONDITIONAL FIELDS
    ------------------------------------------------- */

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


        // Bringing options
        bringingRadios.forEach(radio => {
            radio.disabled = !attending;
            radio.required = attending;
        });


        // Allergy options
        allergyRadios.forEach(radio => {
            radio.disabled = !attending;
            radio.required = attending;
        });

        allergyText.disabled = !hasAllergy;
        allergyText.required = hasAllergy;


        // Adult fields
        adultBox.disabled = !bringing;
        childBox.disabled = !bringing;

        adultCount.disabled = !hasAdult;
        adultCount.required = hasAdult;

        renderNames(hasAdult);


        // Child fields
        childCount.disabled = !hasChild;
        childCount.required = hasChild;

        renderChildAges(hasChild);


        // Validate counts
        const valid = validateGuestCounts(hasAdult, hasChild);

        if (valid && feedbackType === "error") {
            showFeedback("", "pending");
        }
    };


    /* -------------------------------------------------
       EMAIL FALLBACK
    ------------------------------------------------- */

    const showMailtoFallback = (subject, body) => {

        const msg = getMessages();

        const link = document.createElement("a");

        link.href =
            `mailto:${CONFIG.hostEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

        link.textContent = msg.fallbackLink;

        showFeedback(msg.fallbackPrefix, "error");

        feedback.append(link, ".");
    };


    /* -------------------------------------------------
       EVENT LISTENERS
    ------------------------------------------------- */

    form.addEventListener("change", sync);

    adultCount.addEventListener("input", sync);
    childCount.addEventListener("input", sync);

    document.addEventListener("langchange", () => {
        sync();
    });

    sync();


    /* -------------------------------------------------
       FORM SUBMISSION
    ------------------------------------------------- */

    form.addEventListener("submit", async event => {

        event.preventDefault();

        const msg = getMessages();

        const guestName = nameInput.value.trim();

        const isAttending = attendingYes.checked;

        const isBringing =
            isAttending && bringingYes.checked;

        const hasAdult = isBringing && adultBox.checked;
        const hasChild = isBringing && childBox.checked;


        // Validate guest selection
        if (isBringing && !hasAdult && !hasChild) {

            showFeedback(msg.pickGuest, "error");
            return;
        }


        // Validate maximum guest counts
        if (!validateGuestCounts(hasAdult, hasChild)) {
            return;
        }


        // Validate required guest counts
        if (
            (hasAdult && (!adultCount.value || Number(adultCount.value) < 1)) ||
            (hasChild && (!childCount.value || Number(childCount.value) < 1))
        ) {
            showFeedback("Please enter a valid guest count.", "error");
            return;
        }


        // Guest counts
        const extraAdults = hasAdult
            ? parseInt(adultCount.value, 10) || 0
            : 0;

        const adults = isAttending
            ? String(1 + extraAdults)
            : "0";

        const children = hasChild
            ? String(parseInt(childCount.value, 10) || 0)
            : "0";


        // Adult names
        const names = hasAdult
            ? [...adultNames.querySelectorAll("input")]
                .map(input => input.value.trim())
                .join(", ")
            : "N/A";


        // Child ages
        const ages = hasChild
            ? [...childAges.querySelectorAll("input")]
                .map(input => input.value)
                .join(", ")
            : "N/A";


        const bringing = isAttending
            ? (isBringing ? msg.yes : msg.no)
            : "N/A";

        const attending = isAttending
            ? msg.attendingYes
            : msg.attendingNo;

        const allergies = !isAttending
            ? "N/A"
            : allergyYes.checked
                ? allergyText.value.trim()
                : msg.no;

        const remarks = remarksInput.value.trim() || "-";

        const subject =
            `Wedding RSVP: ${guestName} (${isAttending ? "Attending" : "Not Attending"})`;


        // Disable button during submission
        const originalLabel = submitBtn.textContent;

        submitBtn.disabled = true;
        submitBtn.textContent = msg.sending;

        showFeedback("", "pending");


        try {

            const response = await fetch(CONFIG.formEndpoint, {

                method: "POST",

                headers: {
                    "Content-Type": "application/json",
                    Accept: "application/json"
                },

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

                    child_ages: ages,

                    food_allergies_restrictions: allergies,

                    remarks
                })
            });


            const result = await response.json();

            if (!response.ok || !result.success) {
                throw new Error(result.message || "Submission failed");
            }


            // SUCCESS: REPLACE FORM WITH THANK YOU MESSAGE

            const successMessage = isAttending
                ? msg.successYes(guestName)
                : msg.successNo(guestName);

            form.hidden = true;

            showFeedback(successMessage, "success");


        } catch (error) {

            console.error("RSVP submission error:", error);

            const body = [

                `${msg.mailtoName}: ${guestName}`,

                `${msg.mailtoAttending}: ${attending}`,

                `${msg.mailtoBringing}: ${bringing}`,

                `${msg.mailtoAdults}: ${adults}`,

                `${msg.mailtoChildren}: ${children}`,

                `${msg.mailtoGuestNames}: ${names}`,

                `${msg.mailtoChildAges}: ${ages}`,

                `${msg.mailtoAllergies}: ${allergies}`,

                `${msg.mailtoRemarks}: ${remarks}`

            ].join("\n");

            showMailtoFallback(subject, body);

        } finally {

            submitBtn.disabled = false;
            submitBtn.textContent = originalLabel;
        }
    });
}


/* =====================================================
   COUNTDOWN
===================================================== */

function initCountdown() {

    const countdown = document.querySelector(".countdown");

    if (!countdown) return;

    const render = () => {

        const msg = getMessages();

        const today = new Date();

        today.setHours(0, 0, 0, 0);

        const daysLeft = Math.round(
            (CONFIG.weddingDate - today) / MS_PER_DAY
        );

        if (daysLeft > 1) {
            countdown.textContent = msg.daysLeft(daysLeft);
        } else if (daysLeft === 1) {
            countdown.textContent = msg.oneDayLeft;
        } else if (daysLeft === 0) {
            countdown.textContent = msg.today;
        } else {
            countdown.textContent = msg.after;
        }
    };

    render();

    document.addEventListener("langchange", render);

    setInterval(render, 60 * 60 * 1000);
}
