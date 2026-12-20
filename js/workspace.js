
let currentUserId = null;
let currentGroupId = null;

let topics = [];
let sessions = [];

document.addEventListener("DOMContentLoaded", initializeWorkspace);

async function initializeWorkspace() {
    try {
        // 1. Get logged-in user
        const { data: userData, error: userError } =
            await supabaseClient.auth.getUser();

        if (userError) throw userError;

        if (!userData.user) {
            window.location.href = "login.html";
            return;
        }

        currentUserId = userData.user.id;

        // 2. Get group ID from URL
        const params = new URLSearchParams(window.location.search);
        const groupId = Number(params.get("group_id"));

        if (!Number.isSafeInteger(groupId) || groupId <= 0) {
            throw new Error("Invalid group ID. Please open a group from My Groups.");
        }

        currentGroupId = groupId;

        // 3. Verify group membership
        const { data: membership, error: membershipError } =
            await supabaseClient
                .from("group_members")
                .select("student_id")
                .eq("group_id", currentGroupId)
                .eq("student_id", currentUserId)
                .maybeSingle();

        if (membershipError) throw membershipError;

        if (!membership) {
            throw new Error("You are not a member of this study group.");
        }

        // 4. Load group information
        const { data: group, error: groupError } =
            await supabaseClient
                .from("study_groups")
                .select("id, group_name, description, created_by")
                .eq("id", currentGroupId)
                .single();

        if (groupError) throw groupError;

        document.getElementById("groupTitle").textContent =
            group.group_name;

        document.getElementById("groupDescription").textContent =
            group.description || "Collaborate and learn together.";

        // 5. Load group members
        await loadMembers(group);

        // 6. Load topics and sessions
        await loadTopics();
        await loadSessions();

        // 7. Connect forms
        setupTopicForm();
        setupSessionForm();

        // Set minimum session date to today
        const dateInput = document.getElementById("sessionDate");
        dateInput.min = getLocalDate();

        console.log("StudySync workspace connected successfully.");

    } catch (error) {
        console.error("Workspace loading error:", error);
        alert("Unable to load workspace: " + error.message);
    }
}

// Get local date in YYYY-MM-DD format
function getLocalDate() {
    const today = new Date();

    return [
        today.getFullYear(),
        String(today.getMonth() + 1).padStart(2, "0"),
        String(today.getDate()).padStart(2, "0")
    ].join("-");
}

// 8. Load group members
async function loadMembers(group) {
    const { data: members, error } =
        await supabaseClient
            .from("group_members")
            .select("student_id")
            .eq("group_id", currentGroupId);

    if (error) throw error;

    document.getElementById("memberCount").textContent =
        members.length;

    const memberList = document.querySelector(".member-list");
    memberList.innerHTML = "";

    members.forEach(member => {
        const item = document.createElement("div");
        item.className = "member-item";

        const avatar = document.createElement("span");
        avatar.className = "member-avatar";

        const details = document.createElement("div");
        const name = document.createElement("h3");
        const role = document.createElement("p");

        if (member.student_id === currentUserId) {
            avatar.textContent = "Y";
            name.textContent = "You";
        } else {
            avatar.textContent = "M";
            name.textContent = "Group Member";
        }

        role.textContent =
            member.student_id === group.created_by
                ? "Group Creator"
                : "Member";

        details.append(name, role);
        item.append(avatar, details);
        memberList.appendChild(item);
    });
}

// 9. Load topics from Supabase
async function loadTopics() {
    const { data, error } =
        await supabaseClient
            .from("topics")
            .select("id, topic_name, is_completed")
            .eq("group_id", currentGroupId)
            .order("created_at", { ascending: true });

    if (error) throw error;

    topics = data || [];
    renderTopics();
}

// 10. Display topics
function renderTopics() {
    const topicList = document.getElementById("topicList");
    topicList.innerHTML = "";

    document.getElementById("topicCount").textContent =
        topics.length;

    if (topics.length === 0) {
        topicList.textContent = "No topics added yet.";
        return;
    }

    topics.forEach(topic => {
        const item = document.createElement("div");
        item.className = "topic-item";

        if (topic.is_completed) {
            item.classList.add("completed");
        }

        const checkbox = document.createElement("input");
        checkbox.type = "checkbox";
        checkbox.checked = topic.is_completed;

        checkbox.addEventListener("change", async () => {
            checkbox.disabled = true;

            try {
                const { error } = await supabaseClient
                    .from("topics")
                    .update({ is_completed: checkbox.checked })
                    .eq("id", topic.id)
                    .eq("group_id", currentGroupId);

                if (error) throw error;

                topic.is_completed = checkbox.checked;
                renderTopics();

            } catch (error) {
                alert("Unable to update topic: " + error.message);
                checkbox.checked = topic.is_completed;
                checkbox.disabled = false;
            }
        });

        const name = document.createElement("span");
        name.textContent = topic.topic_name;

        const deleteButton = document.createElement("button");
        deleteButton.className = "topic-delete";
        deleteButton.textContent = "Delete";

        deleteButton.addEventListener("click", async () => {
            if (!confirm("Are you sure you want to delete this topic?")) {
                return;
            }

            deleteButton.disabled = true;

            try {
                const { error } = await supabaseClient
                    .from("topics")
                    .delete()
                    .eq("id", topic.id)
                    .eq("group_id", currentGroupId);

                if (error) throw error;

                topics = topics.filter(item => item.id !== topic.id);
                renderTopics();

            } catch (error) {
                alert("Unable to delete topic: " + error.message);
                deleteButton.disabled = false;
            }
        });

        item.append(checkbox, name, deleteButton);
        topicList.appendChild(item);
    });
}

// 11. Add topic to Supabase
function setupTopicForm() {
    const topicForm = document.getElementById("topicForm");

    topicForm.addEventListener("submit", async event => {
        event.preventDefault();

        const input = document.getElementById("topicInput");
        const topicName = input.value.trim();

        if (!topicName) return;

        const button = topicForm.querySelector('button[type="submit"]');
        button.disabled = true;
        button.textContent = "Saving...";

        try {
            const { error } = await supabaseClient
                .from("topics")
                .insert({
                    group_id: currentGroupId,
                    topic_name: topicName,
                    created_by: currentUserId
                });

            if (error) throw error;

            input.value = "";
            await loadTopics();

            alert("Study topic added successfully!");

        } catch (error) {
            alert("Unable to add topic: " + error.message);

        } finally {
            button.disabled = false;
            button.textContent = "Add Topic";
        }
    });
}

// 12. Load upcoming sessions
async function loadSessions() {
    const { data, error } =
        await supabaseClient
            .from("sessions")
            .select("id, session_title, session_date, start_time, end_time")
            .eq("group_id", currentGroupId)
            .gte("session_date", getLocalDate())
            .order("session_date", { ascending: true })
            .order("start_time", { ascending: true });

    if (error) throw error;

    sessions = data || [];
    renderSessions();
}

// 13. Display sessions
function renderSessions() {
    const sessionList = document.getElementById("sessionList");
    sessionList.innerHTML = "";

    document.getElementById("sessionCount").textContent =
        sessions.length;

    if (sessions.length === 0) {
        sessionList.textContent = "No study sessions scheduled yet.";
        return;
    }

    sessions.forEach(session => {
        const item = document.createElement("article");
        item.className = "session-item";

        const title = document.createElement("h3");
        title.textContent = session.session_title;

        const date = document.createElement("p");
        date.textContent = "Date: " + session.session_date;

        const time = document.createElement("p");
        time.textContent =
            `Time: ${session.start_time.slice(0, 5)} - ${session.end_time.slice(0, 5)}`;

        item.append(title, date, time);
        sessionList.appendChild(item);
    });
}

// 14. Schedule session in Supabase
function setupSessionForm() {
    const sessionForm = document.getElementById("sessionForm");

    sessionForm.addEventListener("submit", async event => {
        event.preventDefault();

        const title =
            document.getElementById("sessionTitle").value.trim();

        const date =
            document.getElementById("sessionDate").value;

        const startTime =
            document.getElementById("sessionStartTime").value;

        const endTime =
            document.getElementById("sessionEndTime").value;

        if (!title || !date || !startTime || !endTime) {
            alert("Please complete all session fields.");
            return;
        }

        if (startTime >= endTime) {
            alert("End time must be later than start time.");
            return;
        }

        const selectedDateTime = new Date(`${date}T${startTime}`);

        if (selectedDateTime <= new Date()) {
            alert("Please select a future date and time.");
            return;
        }

        const button = sessionForm.querySelector('button[type="submit"]');
        button.disabled = true;
        button.textContent = "Scheduling...";

        try {
            const { error } = await supabaseClient
                .from("sessions")
                .insert({
                    group_id: currentGroupId,
                    session_title: title,
                    session_date: date,
                    start_time: startTime,
                    end_time: endTime,
                    created_by: currentUserId
                });

            if (error) throw error;

            sessionForm.reset();
            document.getElementById("sessionDate").min = getLocalDate();

            await loadSessions();

            alert("Study session scheduled successfully!");

        } catch (error) {
            alert("Unable to schedule session: " + error.message);

        } finally {
            button.disabled = false;
            button.textContent = "Schedule Session";
        }
    });
}
