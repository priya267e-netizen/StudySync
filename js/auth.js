
// =====================================
// STUDYSYNC - SUPABASE AUTHENTICATION
// =====================================

// LOGIN FUNCTION

const loginForm = document.getElementById("loginForm");

if (loginForm) {
    loginForm.addEventListener("submit", async function (event) {
        event.preventDefault();

        const email = document.getElementById("email").value.trim();
        const password = document.getElementById("password").value;
        const message = document.getElementById("formMessage");

        message.textContent = "Logging in...";

        try {
            const { data, error } =
                await supabaseClient.auth.signInWithPassword({
                    email: email,
                    password: password
                });

            console.log("Login response:", data);
            console.log("Login error:", error);

            if (error) {
                message.textContent = error.message;
                return;
            }

            message.textContent = "Login successful!";

            window.location.href = "dashboard.html";

        } catch (error) {
            console.error("Login failed:", error);
            message.textContent = error.message;
        }
    });
}


// =====================================
// REGISTRATION FUNCTION
// =====================================

const registerForm = document.getElementById("registerForm");

if (registerForm) {
    registerForm.addEventListener("submit", async function (event) {
        event.preventDefault();

        const fullName = document.getElementById("name").value.trim();
        const email = document.getElementById("email").value.trim();
        const password = document.getElementById("password").value;
        const confirmPassword =
            document.getElementById("confirmPassword").value;

        const message = document.getElementById("formMessage");

        if (password !== confirmPassword) {
            message.textContent = "Passwords do not match.";
            return;
        }

        message.textContent = "Creating your account...";

        try {
            const { data, error } =
                await supabaseClient.auth.signUp({
                    email: email,
                    password: password,
                    options: {
                         data: {
                        full_name: fullName
                              },
                              emailRedirectTo: "http://127.0.0.1:5500/profile.html"
                            }
                });

            if (error) throw error;

            if (data.session) {
                const { error: profileError } =
                    await supabaseClient
                        .from("profiles")
                        .upsert({
                            id: data.user.id,
                            full_name: fullName
                        });

                if (profileError) throw profileError;

                message.textContent = "Registration successful!";

                window.location.href = "profile.html";

            } else {
                message.textContent =
                    "Account created! Please check your email to confirm your account.";
            }

        } catch (error) {
            message.textContent = error.message;
        }
    });
}

// =====================================
// FORGOT PASSWORD FUNCTION
// =====================================

const forgotPasswordLink =
    document.getElementById("forgotPasswordLink");

if (forgotPasswordLink) {
    forgotPasswordLink.addEventListener("click", async function (event) {
        event.preventDefault();

        const email = document.getElementById("email").value.trim();
        const message = document.getElementById("formMessage");

        if (!email) {
            message.textContent =
                "Please enter your registered email address first.";
            return;
        }

        message.textContent = "Sending password reset email...";

        try {
            const { error } =
                await supabaseClient.auth.resetPasswordForEmail(email, {
                    redirectTo:
                        "http://127.0.0.1:5500/reset-password.html"
                });

            if (error) throw error;

            message.textContent =
                "Password reset email sent! Please check your inbox.";

        } catch (error) {
            message.textContent = error.message;
        }
    });
}