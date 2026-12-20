
let currentUserId = null;
let students = [];

document.addEventListener("DOMContentLoaded", loadStudyBuddies);

async function loadStudyBuddies() {
    const buddyList = document.getElementById("buddyList");

    try {
        buddyList.textContent = "Loading study buddies...";

        const { data: userData, error: userError } =
            await supabaseClient.auth.getUser();

        if (userError) throw userError;

        if (!userData.user) {
            window.location.href = "login.html";
            return;
        }

        currentUserId = userData.user.id;

        const { data, error } = await supabaseClient.rpc(
            "find_study_buddies"
        );

        if (error) throw error;

        students = (data || []).map(student => ({
            id: student.student_id,
            name: student.full_name,
            department: student.department,
            courses: student.shared_courses || [],
            times: student.shared_days || [],
            goals: student.shared_goals || [],
            score: student.match_score
        }));

        filterStudents();

    } catch (error) {
        console.error("Study buddy loading error:", error);
        buddyList.textContent =
            "Unable to load students: " + error.message;
    }
}

function displayStudents(list) {
    const buddyList = document.getElementById("buddyList");
    const resultCount = document.getElementById("resultCount");

    buddyList.innerHTML = "";
    resultCount.textContent = `${list.length} students found`;

    if (list.length === 0) {
        buddyList.innerHTML =
            '<div class="empty-state">No matching students found yet.</div>';
        return;
    }

    list.forEach(student => {
        const card = document.createElement("article");
        card.className = "buddy-card";

        const top = document.createElement("div");
        top.className = "buddy-top";

        const avatar = document.createElement("div");
        avatar.className = "buddy-avatar";
        avatar.textContent = student.name.charAt(0).toUpperCase();

        const info = document.createElement("div");
        info.className = "buddy-info";

        const name = document.createElement("h3");
        name.textContent = student.name;

        const department = document.createElement("p");
        department.textContent = student.department;

        info.append(name, department);
        top.append(avatar, info);

        const score = document.createElement("span");
        score.className = "match-score";
        score.textContent = `${student.score}% Match`;

        const details = document.createElement("div");
        details.className = "buddy-details";

        [
            `Shared courses: ${student.courses.join(", ") || "None"}`,
            `Shared study days: ${student.times.join(", ") || "None"}`,
            `Shared goals: ${student.goals.join(", ") || "None"}`
        ].forEach(value => {
            const paragraph = document.createElement("p");
            paragraph.textContent = value;
            details.appendChild(paragraph);
        });

        const button = document.createElement("button");
        button.className = "invite-button";
        button.textContent = "Send Invitation";

        button.addEventListener("click", () => {
            sendInvitation(student.id, button);
        });

        card.append(top, score, details, button);
        buddyList.appendChild(card);
    });
}

function filterStudents() {
    const search = document.getElementById("searchInput")
        .value.trim().toLowerCase();

    const course = document.getElementById("courseFilter").value;
    const time = document.getElementById("timeFilter").value;

    const filtered = students
        .filter(student =>
            student.name.toLowerCase().includes(search)
        )
        .filter(student =>
            !course || student.courses.includes(course)
        )
        .filter(student =>
            !time || student.times.includes(time)
        )
        .sort((a, b) => b.score - a.score);

    displayStudents(filtered);
}

async function sendInvitation(receiverId, button) {
    button.disabled = true;
    button.textContent = "Sending...";

    try {
        const { error } = await supabaseClient
            .from("invitations")
            .insert({
                sender_id: currentUserId,
                receiver_id: receiverId,
                status: "pending"
            });

        if (error) throw error;

        button.textContent = "Invitation Sent";

    } catch (error) {
        console.error("Invitation error:", error);

        button.disabled = false;
        button.textContent = "Send Invitation";

        alert("Unable to send invitation: " + error.message);
    }
}

document.getElementById("searchButton")
    .addEventListener("click", filterStudents);

document.getElementById("searchInput")
    .addEventListener("input", filterStudents);

document.getElementById("courseFilter")
    .addEventListener("change", filterStudents);

document.getElementById("timeFilter")
    .addEventListener("change", filterStudents);
