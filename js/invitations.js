
let currentUserId = null;
let receivedInvitations = [];
let sentInvitations = [];

document.addEventListener("DOMContentLoaded", loadInvitations);

async function loadInvitations() {
    const receivedList = document.getElementById("receivedList");
    const sentList = document.getElementById("sentList");

    try {
        receivedList.textContent = "Loading invitations...";
        sentList.textContent = "Loading invitations...";

        const { data: userData, error: userError } =
            await supabaseClient.auth.getUser();

        if (userError) throw userError;

        if (!userData.user) {
            window.location.href = "login.html";
            return;
        }

        currentUserId = userData.user.id;

        const { data, error } = await supabaseClient.rpc(
            "get_my_invitations"
        );

        if (error) throw error;

        receivedInvitations = (data || [])
            .filter(item => item.receiver_id === currentUserId)
            .map(item => ({
                id: item.invitation_id,
                name: item.sender_name,
                status: item.invitation_status,
                groupId: item.group_id
            }));

        sentInvitations = (data || [])
            .filter(item => item.sender_id === currentUserId)
            .map(item => ({
                id: item.invitation_id,
                name: item.receiver_name,
                status: item.invitation_status,
                groupId: item.group_id
            }));

        renderInvitations();

    } catch (error) {
        console.error("Invitation loading error:", error);

        receivedList.textContent =
            "Unable to load invitations: " + error.message;

        sentList.textContent = "";
    }
}

function updateStats() {
    document.getElementById("pendingCount").textContent =
        receivedInvitations.filter(
            item => item.status === "pending"
        ).length;

    document.getElementById("acceptedCount").textContent =
        receivedInvitations.filter(
            item => item.status === "accepted"
        ).length;

    document.getElementById("rejectedCount").textContent =
        receivedInvitations.filter(
            item => item.status === "rejected"
        ).length;
}

function createInvitationCard(invitation, received) {
    const card = document.createElement("article");
    card.className = "invitation-card";

    const name = document.createElement("h3");
    name.textContent = invitation.name;

    const status = document.createElement("span");
    status.className = "status-label";
    status.textContent = invitation.status.toUpperCase();

    card.append(name);

    if (received && invitation.status === "pending") {
        const actions = document.createElement("div");
        actions.className = "invitation-actions";

        const accept = document.createElement("button");
        accept.className = "accept-button";
        accept.textContent = "Accept";

        accept.addEventListener("click", () => {
            updateInvitation(invitation, "accepted", accept);
        });

        const reject = document.createElement("button");
        reject.className = "reject-button";
        reject.textContent = "Reject";

        reject.addEventListener("click", () => {
            updateInvitation(invitation, "rejected", reject);
        });

        actions.append(accept, reject);
        card.append(actions);
    } else {
        card.append(status);
    }

    return card;
}

async function updateInvitation(invitation, newStatus, button) {
    button.disabled = true;
    button.textContent = "Updating...";

    try {
        const { data, error } = await supabaseClient
            .from("invitations")
            .update({ status: newStatus })
            .eq("id", invitation.id)
            .eq("receiver_id", currentUserId)
            .eq("status", "pending")
            .select("id");

        if (error) throw error;

        if (!data || data.length === 0) {
            throw new Error(
                "Invitation was already updated or is no longer available."
            );
        }

        // If this is a group invitation, add the receiver
        // to the group after accepting it.
        if (newStatus === "accepted" && invitation.groupId) {
            const { error: memberError } = await supabaseClient
                .from("group_members")
                .upsert({
                    group_id: invitation.groupId,
                    student_id: currentUserId
                }, {
                    onConflict: "group_id,student_id",
                    ignoreDuplicates: true
                });

            if (memberError) {
                console.error("Group membership error:", memberError);
                alert(
                    "Invitation accepted, but group membership " +
                    "could not be updated: " + memberError.message
                );
            }
        }

        invitation.status = newStatus;
        renderInvitations();

    } catch (error) {
        console.error("Invitation update error:", error);

        alert("Unable to update invitation: " + error.message);

        button.disabled = false;
        button.textContent =
            newStatus === "accepted" ? "Accept" : "Reject";
    }
}

function renderInvitations() {
    const receivedList = document.getElementById("receivedList");
    const sentList = document.getElementById("sentList");

    receivedList.innerHTML = "";
    sentList.innerHTML = "";

    if (receivedInvitations.length === 0) {
        receivedList.textContent = "No received invitations.";
    } else {
        receivedInvitations.forEach(invitation => {
            receivedList.appendChild(
                createInvitationCard(invitation, true)
            );
        });
    }

    if (sentInvitations.length === 0) {
        sentList.textContent = "No sent invitations.";
    } else {
        sentInvitations.forEach(invitation => {
            sentList.appendChild(
                createInvitationCard(invitation, false)
            );
        });
    }

    updateStats();
}
