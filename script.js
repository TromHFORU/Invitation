/* ==========================================================================
   WEDDING SITE SCRIPT
   --------------------------------------------------------------------------
   1. Configuration
   2. Side navigation
   3. RSVP form (Web3Forms, with mailto fallback)
   4. Gift copy button (only active if the button exists in the HTML)
   5. Wedding countdown
   ========================================================================== */

"use strict";

document.addEventListener("DOMContentLoaded", () => {
    initSideNavigation();
    initRsvpForm();
    initGiftCopyButton();
    initCountdown();
});


/* ==========================================================================
   1. CONFIGURATION
   ========================================================================== */

const CONFIG = {
    hostEmail: "romanthapa074@gmail.com",
    accessKey: "a953da46-db2b-47b3-9e85-d3008883c9d4",
    formEndpoint: "https://api.web3forms.com/submit",
    siteName: "Wedding of Rakshya & Paul",
    weddingDate: new Date(2027, 0, 15), // months are 0-indexed: 0 = January
    navRevealDelay: 300                 // ms before the side nav fades in
};

const MS_PER_DAY = 1000 * 60 * 60 * 24;



/* ==========================================================================
   2. SIDE NAVIGATION
   Smoothly reveals navigation and highlights current section.
   ========================================================================== */

function initSideNavigation() {
    const sideNav = document.querySelector(".side-nav");
    const sections = document.querySelectorAll("section[id]");
    const navLinks = document.querySelectorAll(".side-nav a");

    if (!sideNav || sections.length === 0) return;

    let ticking = false;
    let revealTimer = null;

    const getCurrentSection = () => {
        const activationPoint = window.innerHeight * 0.35;
        let current = sections[0];

        sections.forEach((section) => {
            if (section.getBoundingClientRect().top <= activationPoint) {
                current = section;
            }
        });

        return current;
    };

    const setNavVisibility = (visible) => {

        if (!visible) {
            clearTimeout(revealTimer);
            revealTimer = null;

            sideNav.classList.remove("show");
            return;
        }

        if (
            !sideNav.classList.contains("show") &&
            revealTimer === null
        ) {
            revealTimer = setTimeout(() => {
                sideNav.classList.add("show");
                revealTimer = null;
            }, CONFIG.navRevealDelay);
        }
    };

    const setActiveLink = (sectionId) => {
        navLinks.forEach((link) => {

            const isActive =
                link.getAttribute("href") === `#${sectionId}`;

            link.classList.toggle("active", isActive);

            if (isActive) {
                link.setAttribute("aria-current", "location");
            } else {
                link.removeAttribute("aria-current");
            }
        });
    };

    const update = () => {
        const current = getCurrentSection();

        setNavVisibility(current.id !== "intro");
        setActiveLink(current.id);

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



/* ==========================================================================
   3. RSVP FORM
   ========================================================================== */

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

    /* Show guest and meal fields only when the guest is attending */
    const setAttending = (isAttending) => {
        details.classList.toggle("hidden", !isAttending);
        adultInput.required = isAttending;
        mealSelect.required = isAttending;
    };

    radios.forEach((radio) => {
        radio.addEventListener("change", (event) => {
            setAttending(event.target.value === "yes");
        });
    });

    const showFeedback = (message, state) => {
        feedback.className = `rsvp-feedback is-${state}`;
        feedback.textContent = message;
    };

    /* If sending fails, offer a pre-filled email instead */
    const showMailtoFallback = (subject, body) => {
        const link = document.createElement("a");
        link.href = `mailto:${CONFIG.hostEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
        link.textContent = "Click here to send via email";

        feedback.className = "rsvp-feedback is-error";
        feedback.textContent = "Could not send automatically. ";
        feedback.append(link, ".");
    };

    form.addEventListener("submit", async (event) => {
        event.preventDefault();

        const guestName = nameInput.value.trim();
        const attendingRadio = form.querySelector('input[name="attending"]:checked');
        const isAttending = attendingRadio?.value === "yes";

        const adults = isAttending ? adultInput.value : "0";
        const children = isAttending ? childInput.value : "0";
        const meal = isAttending ? mealSelect.options[mealSelect.selectedIndex].text : "N/A";
        const attendingLabel = isAttending ? "Yes, I will be there" : "Sorry, I can't make it";
        const subject = `Wedding RSVP: ${guestName} (${isAttending ? "Attending" : "Not Attending"})`;

        const payload = {
            access_key: CONFIG.accessKey,
            subject,
            from_name: `${CONFIG.siteName} RSVP`,
            name: guestName,
            attending: attendingLabel,
            adult_guests: adults,
            child_guests: children,
            meal_preference: meal
        };

        const originalLabel = submitBtn.textContent;
        submitBtn.disabled = true;
        submitBtn.textContent = "Sending…";
        feedback.className = "rsvp-feedback";
        feedback.textContent = "";

        try {
            const response = await fetch(CONFIG.formEndpoint, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Accept": "application/json"
                },
                body: JSON.stringify(payload)
            });

            const result = await response.json();

            if (!result.success) {
                throw new Error(result.message || "Submission failed");
            }

            showFeedback(
                isAttending
                    ? `Thank you, ${guestName}! Your RSVP has been received. We can't wait to celebrate with you!`
                    : `Thank you for letting us know, ${guestName}. You will be missed!`,
                "success"
            );

            form.reset();
            setAttending(false);
        } catch (error) {
            showMailtoFallback(
                subject,
                [
                    `Name: ${guestName}`,
                    `Attending: ${attendingLabel}`,
                    `Adults (18+): ${adults}`,
                    `Children (0-17): ${children}`,
                    `Meal Preference: ${meal}`
                ].join("\n")
            );
        } finally {
            submitBtn.disabled = false;
            submitBtn.textContent = originalLabel;
        }
    });
}


/* ==========================================================================
   4. GIFT COPY BUTTON
   Does nothing while the bank-details block is commented out in the HTML.
   ========================================================================== */

function initGiftCopyButton() {
    const copyBtn = document.querySelector(".copy-gift-btn");
    const copyFeedback = document.querySelector("#copy-feedback");

    if (!copyBtn || !copyFeedback) return;

    copyBtn.addEventListener("click", async () => {
        const targetId = copyBtn.dataset.copyTarget;
        const text = document.getElementById(targetId)?.textContent.trim();

        if (!text) return;

        try {
            await navigator.clipboard.writeText(text);
            copyFeedback.textContent = "Copied to clipboard!";
        } catch (error) {
            copyFeedback.textContent = "Unable to copy automatically.";
        }

        setTimeout(() => {
            copyFeedback.textContent = "";
        }, 2500);
    });
}


/* ==========================================================================
   5. WEDDING COUNTDOWN
   ========================================================================== */

function initCountdown() {
    const countdown = document.querySelector(".countdown");

    if (!countdown) return;

    const getMessage = () => {
        const now = new Date();
        const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const daysLeft = Math.round((CONFIG.weddingDate - today) / MS_PER_DAY);

        if (daysLeft > 1) return `${daysLeft} days to go`;
        if (daysLeft === 1) return "1 day to go";
        if (daysLeft === 0) return "Today is the day!";
        return "Happily Ever After!";
    };

    const render = () => {
        countdown.textContent = getMessage();
    };

    render();

    // Refresh hourly so the number rolls over after midnight
    setInterval(render, 1000 * 60 * 60);
}