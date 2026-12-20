
const feedbackForm = document.getElementById("feedbackForm");
const sessionSelect = document.getElementById("sessionSelect");
const feedbackComment = document.getElementById("feedbackComment");
const starButtons = document.querySelectorAll("#starRating button");

const ratingMessage = document.getElementById("ratingMessage");
const formMessage = document.getElementById("formMessage");
const reviewsList = document.getElementById("reviewsList");

let selectedRating = 0;
let currentUserId = null;
let reviews = [];

document.addEventListener("DOMContentLoaded", initializeFeedback);

async function initializeFeedback() {
    try {
        const { data: { user }, error } =
            await supabaseClient.auth.getUser();

        if (error) throw error;

        if (!user) {
            window.location.href = "login.html";
            return;
        }

        currentUserId = user.id;

        await loadStudySessions();
        await loadReviews();

        setupStarRating();
        feedbackForm.addEventListener("submit", submitFeedback);

    } catch (error) {
        console.error("Feedback initialization error:", error);
        formMessage.textContent = "Unable to load feedback. Please try again.";
    }
}

// Load sessions from the user's study groups
async function loadStudySessions() {
    sessionSelect.innerHTML =
        '<option value="">Loading study sessions...</option>';

    const { data: memberships, error: memberError } =
        await supabaseClient
            .from("group_members")
            .select("group_id")
            .eq("student_id", currentUserId);

    if (memberError) throw memberError;

    if (!memberships || memberships.length === 0) {
        sessionSelect.innerHTML =
            '<option value="">No study groups found</option>';
        return;
    }

    const groupIds = memberships.map(item => item.group_id);

    const { data: sessions, error: sessionError } =
        await supabaseClient
            .from("sessions")
            .select("id, session_title, session_date, start_time")
            .in("group_id", groupIds)
            .order("session_date", { ascending: false });

    if (sessionError) throw sessionError;

    sessionSelect.innerHTML =
        '<option value="">Choose a study session</option>';

    if (!sessions || sessions.length === 0) {
        sessionSelect.innerHTML =
            '<option value="">No sessions available</option>';
        return;
    }

    sessions.forEach(session => {
        const option = document.createElement("option");
        option.value = session.id;

        option.textContent =
            `${session.session_title} (${session.session_date})`;

        sessionSelect.appendChild(option);
    });
}

// Star rating
function setupStarRating() {
    starButtons.forEach(button => {
        button.addEventListener("click", () => {
            selectedRating = Number(button.dataset.rating);

            starButtons.forEach(star => {
                star.classList.toggle(
                    "selected",
                    Number(star.dataset.rating) <= selectedRating
                );
            });

            ratingMessage.textContent =
                `You selected ${selectedRating} out of 5 stars.`;
        });
    });
}

// Load feedback submitted by the current user
async function loadReviews() {
    const { data, error } = await supabaseClient
        .from("feedback")
        .select(`
            id,
            session_id,
            rating,
            comment,
            created_at,
            sessions (
                session_title
            )
        `)
        .eq("student_id", currentUserId)
        .order("created_at", { ascending: false });

    if (error) throw error;

    reviews = (data || []).map(item => ({
        session: item.sessions?.session_title || "Study Session",
        rating: item.rating,
        comment: item.comment,
        date: new Date(item.created_at).toLocaleDateString()
    }));

    displayReviews();
}

// Display reviews
function displayReviews() {
    reviewsList.innerHTML = "";

    if (reviews.length === 0) {
        reviewsList.innerHTML =
            '<p class="empty-reviews">No feedback submitted yet.</p>';
    }

    reviews.forEach(review => {
        const item = document.createElement("div");
        item.className = "review-item";

        const title = document.createElement("h3");
        title.textContent = review.session;

        const stars = document.createElement("div");
        stars.className = "review-stars";
        stars.textContent =
            "★".repeat(review.rating) +
            "☆".repeat(5 - review.rating);

        const comment = document.createElement("p");
        comment.textContent = review.comment;

        const date = document.createElement("p");
        date.className = "review-date";
        date.textContent = review.date;

        item.append(title, stars, comment, date);
        reviewsList.appendChild(item);
    });

    updateSummary();
}

// Update summary for the current user's reviews
function updateSummary() {
    const total = reviews.length;

    const average = total === 0
        ? 0
        : reviews.reduce((sum, item) =>
            sum + item.rating, 0) / total;

    document.getElementById("totalReviews").textContent = total;
    document.getElementById("averageRating").textContent =
        average.toFixed(1) + " ★";
}

// Submit feedback to Supabase
async function submitFeedback(event) {
    event.preventDefault();

    const sessionId = sessionSelect.value;
    const comment = feedbackComment.value.trim();

    if (!sessionId) {
        formMessage.textContent = "Please select a study session.";
        return;
    }

    if (selectedRating === 0) {
        formMessage.textContent = "Please select a star rating.";
        return;
    }

    if (!comment) {
        formMessage.textContent = "Please enter your feedback.";
        return;
    }

    const { error } = await supabaseClient
        .from("feedback")
        .insert({
            session_id: Number(sessionId),
            student_id: currentUserId,
            rating: selectedRating,
            comment: comment
        });

    if (error) {
        console.error("Feedback submission error:", error);

        if (error.code === "23505") {
            formMessage.textContent =
                "You have already submitted feedback for this session.";
        } else {
            formMessage.textContent =
                "Unable to submit feedback. Please try again.";
        }

        return;
    }

    formMessage.textContent = "Feedback submitted successfully!";

    feedbackForm.reset();
    selectedRating = 0;

    starButtons.forEach(star => {
        star.classList.remove("selected");
    });

    ratingMessage.textContent = "Select your rating.";

    await loadReviews();
}
