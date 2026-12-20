
let studyGroups = [];
let currentUserId = null;

document.addEventListener("DOMContentLoaded", initializeGroups);

async function initializeGroups() {
    const groupList = document.getElementById("groupList");

    try {
        groupList.textContent = "Loading your study groups...";

        // 1. Check logged-in student
        const { data: userData, error: userError } =
            await supabaseClient.auth.getUser();

        if (userError) throw userError;

        if (!userData.user) {
            window.location.href = "login.html";
            return;
        }

        currentUserId = userData.user.id;

        // 2. Load groups visible to this student
        const { data: groups, error: groupError } =
            await supabaseClient
                .from("study_groups")
                .select("id, group_name, description, created_by")
                .order("created_at", { ascending: false });

        if (groupError) throw groupError;

        // 3. Load membership information
        if (groups.length > 0) {
            const groupIds = groups.map(group => group.id);

            const { data: memberships, error: memberError } =
                await supabaseClient
                    .from("group_members")
                    .select("group_id, student_id")
                    .in("group_id", groupIds);

            if (memberError) throw memberError;

            studyGroups = groups.map(group => {
                const memberCount = memberships.filter(
                    member => member.group_id === group.id
                ).length;

                const description = group.description || "";
                const courseMatch = description.match(
                    /^Course: (.*)$/m
                );
                const goalMatch = description.match(
                    /^Goal: (.*)$/m
                );

                return {
                    id: group.id,
                    name: group.group_name,
                    course: courseMatch
                        ? courseMatch[1]
                        : "Not specified",
                    goal: goalMatch
                        ? goalMatch[1]
                        : description,
                    members: memberCount
                };
            });
        } else {
            studyGroups = [];
        }

        renderGroups();

    } catch (error) {
        console.error("Group loading error:", error);
        groupList.textContent =
            "Unable to load groups: " + error.message;
    }
}

// 4. Display groups
function renderGroups() {
    const groupList = document.getElementById("groupList");

    groupList.innerHTML = "";

    document.getElementById("totalGroups").textContent =
        studyGroups.length;

    document.getElementById("totalMembers").textContent =
        studyGroups.reduce(
            (total, group) => total + group.members, 0
        );

    if (studyGroups.length === 0) {
        groupList.textContent =
            "No study groups yet. Create your first group!";
        return;
    }

    studyGroups.forEach(group => {
        const card = document.createElement("article");
        card.className = "group-card";

        const icon = document.createElement("div");
        icon.className = "group-icon";
        icon.textContent = "📚";

        const title = document.createElement("h3");
        title.textContent = group.name;

        const course = document.createElement("p");
        course.textContent = `Course: ${group.course}`;

        const goal = document.createElement("p");
        goal.textContent = `Goal: ${group.goal}`;

        const members = document.createElement("p");
        members.textContent = `👥 ${group.members} Members`;

        const openButton = document.createElement("button");
        openButton.textContent = "Open Group Workspace";

        openButton.addEventListener("click", () => {
            window.location.href =
                `workspace.html?group_id=${encodeURIComponent(group.id)}`;
        });

        card.append(
            icon,
            title,
            course,
            goal,
            members,
            openButton
        );

        groupList.appendChild(card);
    });
}

// 5. Dialog controls
const dialog = document.getElementById("groupDialog");

document.getElementById("createGroupButton")
    .addEventListener("click", () => dialog.showModal());

document.getElementById("cancelGroupButton")
    .addEventListener("click", () => dialog.close());

// 6. Create a group in Supabase
document.getElementById("createGroupForm")
    .addEventListener("submit", async event => {
        event.preventDefault();

        const submitButton =
            event.target.querySelector('button[type="submit"]');

        const name =
            document.getElementById("groupName").value.trim();

        const course =
            document.getElementById("groupCourse").value.trim();

        const goal =
            document.getElementById("groupGoal").value.trim();

        if (!name || !course || !goal) {
            alert("Please complete all fields.");
            return;
        }

        submitButton.disabled = true;
        submitButton.textContent = "Creating...";

        let createdGroupId = null;

        try {
            // Insert group record
            const { data: newGroup, error: createError } =
                await supabaseClient
                    .from("study_groups")
                    .insert({
                        group_name: name,
                        description:
                            `Course: ${course}\nGoal: ${goal}`,
                        created_by: currentUserId
                    })
                    .select("id")
                    .single();

            if (createError) throw createError;

            createdGroupId = newGroup.id;

            // Add creator as first group member
            const { error: memberError } =
                await supabaseClient
                    .from("group_members")
                    .insert({
                        group_id: createdGroupId,
                        student_id: currentUserId
                    });

            if (memberError) throw memberError;

            event.target.reset();
            dialog.close();

            await initializeGroups();

            alert("Study group created successfully!");

        } catch (error) {
            console.error("Group creation error:", error);

            // Clean up the group if membership insertion failed
            if (createdGroupId !== null) {
                await supabaseClient
                    .from("study_groups")
                    .delete()
                    .eq("id", createdGroupId)
                    .eq("created_by", currentUserId);
            }

            alert("Unable to create group: " + error.message);

        } finally {
            submitButton.disabled = false;
            submitButton.textContent = "Create Group";
        }
    });
