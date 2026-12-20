
const profileForm = document.getElementById("profileForm");
const profileMessage = document.getElementById("profileMessage");

// Preferred study time mapping
const studyTimeRanges = {
    Morning: {
        start_time: "08:00",
        end_time: "12:00"
    },
    Afternoon: {
        start_time: "12:00",
        end_time: "16:00"
    },
    Evening: {
        start_time: "16:00",
        end_time: "20:00"
    },
    Night: {
        start_time: "20:00",
        end_time: "23:00"
    }
};

if (profileForm) {

    profileForm.addEventListener("submit", async function (event) {
        event.preventDefault();

        profileMessage.textContent = "Saving your profile...";

        try {
            // 1. Get logged-in student
            const { data: userData, error: userError } =
                await supabaseClient.auth.getUser();

            if (userError) throw userError;

            const user = userData.user;

            if (!user) {
                window.location.href = "login.html";
                return;
            }

            // 2. Read form information
            const fullName =
                document.getElementById("studentName").value.trim();

            const department =
                document.getElementById("department").value.trim();

            const academicYear =
                document.getElementById("year").value;

            const courseInput =
                document.getElementById("courses").value;

            const preferredTime =
                document.getElementById("studyTime").value;

            const learningGoals =
                document.getElementById("goals").value.trim();

            const selectedDays = Array.from(
                document.querySelectorAll(
                    'input[name="days"]:checked'
                )
            ).map(input => input.value);

            if (selectedDays.length === 0) {
                profileMessage.textContent =
                    "Please select at least one available study day.";
                return;
            }

            // 3. Process course names
            const courseNames = [
                ...new Set(
                    courseInput
                        .split(",")
                        .map(course => course.trim())
                        .filter(Boolean)
                )
            ];

            if (courseNames.length === 0) {
                profileMessage.textContent =
                    "Please enter at least one course.";
                return;
            }

            // 4. Match courses with Supabase course table
            const { data: availableCourses, error: courseError } =
                await supabaseClient
                    .from("courses")
                    .select("id, course_name");

            if (courseError) throw courseError;

            const selectedCourses = courseNames.map(name => {
                return availableCourses.find(
                    course =>
                        course.course_name.toLowerCase() ===
                        name.toLowerCase()
                );
            });

            if (selectedCourses.some(course => !course)) {
                profileMessage.textContent =
                    "One or more courses are not in our course list. " +
                    "Please use the course names available in Supabase.";
                return;
            }

            // 5. Save student profile
            const { error: profileError } =
                await supabaseClient
                    .from("profiles")
                    .upsert({
                        id: user.id,
                        full_name: fullName,
                        department: department,
                        academic_year: academicYear
                    }, {
                        onConflict: "id"
                    });

            if (profileError) throw profileError;

            // 6. Replace student's course selections
            const { error: deleteCoursesError } =
                await supabaseClient
                    .from("student_courses")
                    .delete()
                    .eq("student_id", user.id);

            if (deleteCoursesError) throw deleteCoursesError;

            const courseRows = selectedCourses.map(course => ({
                student_id: user.id,
                course_id: course.id
            }));

            const { error: insertCoursesError } =
                await supabaseClient
                    .from("student_courses")
                    .insert(courseRows);

            if (insertCoursesError) throw insertCoursesError;

            // 7. Save availability
            const { error: deleteAvailabilityError } =
                await supabaseClient
                    .from("availability")
                    .delete()
                    .eq("student_id", user.id);

            if (deleteAvailabilityError) {
                throw deleteAvailabilityError;
            }

            const timeRange = studyTimeRanges[preferredTime];

            const availabilityRows = selectedDays.map(day => ({
                student_id: user.id,
                day_of_week: day,
                start_time: timeRange.start_time,
                end_time: timeRange.end_time
            }));

            const { error: availabilityError } =
                await supabaseClient
                    .from("availability")
                    .insert(availabilityRows);

            if (availabilityError) throw availabilityError;

            // 8. Save learning goals
            const { error: deleteGoalsError } =
                await supabaseClient
                    .from("goals")
                    .delete()
                    .eq("student_id", user.id);

            if (deleteGoalsError) throw deleteGoalsError;

            const { error: goalsError } =
                await supabaseClient
                    .from("goals")
                    .insert({
                        student_id: user.id,
                        goal_title: "Student Learning Goals",
                        description: learningGoals
                    });

            if (goalsError) throw goalsError;

            // 9. Success
            profileMessage.textContent =
                "Profile saved successfully! Redirecting...";

            setTimeout(() => {
                window.location.href = "dashboard.html";
            }, 1500);

        } catch (error) {
            console.error("Profile saving error:", error);

            profileMessage.textContent =
                "Unable to save profile: " + error.message;
        }
    });
}
