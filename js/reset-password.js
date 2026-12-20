
const resetForm = document.getElementById("resetPasswordForm");
const message = document.getElementById("resetMessage");

async function checkRecoverySession() {
    const { data, error } =
        await supabaseClient.auth.getSession();

    if (error) {
        message.textContent = error.message;
        return false;
    }

    if (!data.session) {
        message.textContent =
            "Recovery session not found. Please open a fresh password reset email.";
        return false;
    }

    return true;
}

if (resetForm) {
    resetForm.addEventListener("submit", async function (event) {
        event.preventDefault();

        const newPassword =
            document.getElementById("newPassword").value;

        const confirmPassword =
            document.getElementById("confirmNewPassword").value;

        if (newPassword !== confirmPassword) {
            message.textContent = "Passwords do not match.";
            return;
        }

        message.textContent = "Checking recovery session...";

        try {
            const sessionAvailable = await checkRecoverySession();

            if (!sessionAvailable) return;

            message.textContent = "Updating password...";

            const { error } = await supabaseClient.auth.updateUser({
                password: newPassword
            });

            if (error) throw error;

            message.textContent =
                "Password updated successfully! Please log in.";

            resetForm.reset();

            await supabaseClient.auth.signOut();

        } catch (error) {
            console.error("Password reset error:", error);
            message.textContent = error.message;
        }
    });
}

supabaseClient.auth.getSession().then(({ data, error }) => {
    console.log("Session available:", !!data.session);
    console.log("Session error:", error);
});