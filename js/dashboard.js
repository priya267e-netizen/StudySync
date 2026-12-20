
document.addEventListener("DOMContentLoaded", loadDashboard);

async function loadDashboard() {
    try {
        const { data: userData, error: userError } =
            await supabaseClient.auth.getUser();

        if (userError) throw userError;

        const user = userData.user;

        if (!user) {
            window.location.href = "login.html";
            return;
        }

        // Load profile
        const { data: profile, error: profileError } =
            await supabaseClient
                .from("profiles")
                .select("full_name, department, academic_year")
                .eq("id", user.id)
                .maybeSingle();

        if (profileError) throw profileError;

        if (!profile) {
            window.location.href = "profile.html";
            return;
        }

        document.getElementById("welcomeName").textContent =
            `Welcome, ${profile.full_name}!`;

        document.querySelector(".user-avatar").textContent =
            profile.full_name.charAt(0).toUpperCase();

        // Load courses
        const { data: courses, error: coursesError } =
            await supabaseClient
                .from("student_courses")
                .select("courses(course_name)")
                .eq("student_id", user.id);

        if (coursesError) throw coursesError;

        // Load availability
        const { data: availability, error: availabilityError } =
            await supabaseClient
                .from("availability")
                .select("day_of_week, start_time, end_time")
                .eq("student_id", user.id);

        if (availabilityError) throw availabilityError;

        // Load goals
        const { data: goals, error: goalsError } =
            await supabaseClient
                .from("goals")
                .select("goal_title, description")
                .eq("student_id", user.id);

        if (goalsError) throw goalsError;

        // Count pending invitations
        const { count: pendingCount, error: invitationError } =
            await supabaseClient
                .from("invitations")
                .select("*", { count: "exact", head: true })
                .eq("receiver_id", user.id)
                .eq("status", "pending");

        if (invitationError) throw invitationError;

        document.getElementById("invitationCount").textContent =
            pendingCount ?? 0;

        // Load group memberships
        const { data: memberships, error: memberError } =
            await supabaseClient
                .from("group_members")
                .select("group_id")
                .eq("student_id", user.id);

        if (memberError) throw memberError;

        document.getElementById("groupCount").textContent =
            memberships?.length ?? 0;

        const groupIds = (memberships || []).map(item => item.group_id);

        // Load upcoming sessions
        let upcomingSessions = [];

        if (groupIds.length > 0) {
            const today = new Date().toLocaleDateString("en-CA");

            const { data: sessions, error: sessionError } =
                await supabaseClient
                    .from("sessions")
                    .select("id, group_id, session_title, session_date, start_time, end_time")
                    .in("group_id", groupIds)
                    .gte("session_date", today)
                    .order("session_date", { ascending: true });

            if (sessionError) throw sessionError;

            upcomingSessions = sessions || [];
        }

        document.getElementById("sessionCount").textContent =
            upcomingSessions.length;

        // Count accepted invitations as study connections.
        // This is an invitation-based count, not a unique buddy count.
        const { count: acceptedCount, error: acceptedError } =
            await supabaseClient
                .from("invitations")
                .select("*", { count: "exact", head: true })
                .or(`sender_id.eq.${user.id},receiver_id.eq.${user.id}`)
                .eq("status", "accepted");

        if (acceptedError) throw acceptedError;

        document.getElementById("buddyCount").textContent =
            acceptedCount ?? 0;

        // Display profile card
        const dashboardGrid =
            document.querySelector(".dashboard-grid");

        const oldProfileCard =
            document.getElementById("myLearningProfile");

        if (oldProfileCard) oldProfileCard.remove();

        const profileCard = document.createElement("div");
        profileCard.className = "content-card";
        profileCard.id = "myLearningProfile";

        const courseNames = (courses || [])
            .map(item => item.courses?.course_name)
            .filter(Boolean);

        const availableDays = (availability || [])
            .map(item => item.day_of_week);

        profileCard.innerHTML = `
            <h2>My Learning Profile</h2>
            <p><strong>Name:</strong> ${escapeHTML(profile.full_name)}</p>
            <p><strong>Department:</strong> ${escapeHTML(profile.department)}</p>
            <p><strong>Academic Year:</strong> ${escapeHTML(profile.academic_year)}</p>

            <h3>My Courses</h3>
            <p>${courseNames.length
                ? courseNames.map(escapeHTML).join(", ")
                : "No courses added yet."}</p>

            <h3>Available Study Days</h3>
            <p>${availableDays.length
                ? availableDays.map(escapeHTML).join(", ")
                : "No availability added yet."}</p>

            <h3>Learning Goals</h3>
            <p>${goals?.length
                ? goals.map(item => escapeHTML(item.description || ""))
                    .join("<br>")
                : "No learning goals added yet."}</p>
        `;

        dashboardGrid.appendChild(profileCard);

        // Display upcoming sessions
        const sessionCard = Array.from(
            dashboardGrid.querySelectorAll(".content-card")
        ).find(card =>
            card.querySelector("h2")?.textContent.trim() ===
            "Upcoming Study Sessions"
        );

        if (sessionCard) {
            const oldMessage = sessionCard.querySelector(".empty-message");
            if (oldMessage) oldMessage.remove();

            const oldList = sessionCard.querySelector(".session-list");
            if (oldList) oldList.remove();

            const sessionList = document.createElement("div");
            sessionList.className = "session-list";

            if (upcomingSessions.length === 0) {
                sessionList.textContent =
                    "No upcoming sessions yet.";
            } else {
                upcomingSessions.forEach(session => {
                    const item = document.createElement("p");

                    item.textContent =
                        `${session.session_title} — ${session.session_date} | ${session.start_time}`;

                    sessionList.appendChild(item);
                });
            }

            sessionCard.insertBefore(
                sessionList,
                sessionCard.querySelector(".text-link")
            );
        }

        console.log("StudySync dashboard loaded successfully.");

    } catch (error) {
        console.error("Dashboard loading error:", error);
        alert("Unable to load dashboard: " + error.message);
    }
}

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[character]);
}
