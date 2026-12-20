# StudySync – Student Study Buddy Matching Platform

**Find your study partner. Learn together. Grow together.**

StudySync is a student collaboration platform designed to help students find compatible study partners, create study groups, organize learning sessions, and share feedback.

The platform encourages collaborative learning by connecting students with similar academic interests, courses, availability, and learning goals.

## 🎯 Project Objective

The main objective of StudySync is to make collaborative learning easier by helping students:

- Find study buddies with similar interests.
- Connect with students studying the same courses.
- Create and manage study groups.
- Organize study topics and learning sessions.
- Send and manage study invitations.
- Share feedback and rate study sessions.

## ✨ Key Features

### 1. User Authentication
- Student registration and login.
- Password recovery.
- Secure authentication using Supabase.

### 2. Student Profile Management
- Create and update student profiles.
- Add department and academic year.
- Select courses, available days, and study preferences.
- Define personal learning goals.

### 3. Find Study Buddies
- Discover compatible study partners.
- Match students based on shared courses, availability, and learning goals.
- View matching results.

### 4. Study Invitations
- Send study invitations.
- View received and sent invitations.
- Accept or reject invitations.

### 5. Study Groups
- Create study groups.
- Manage group membership.
- View group information.

### 6. Group Workspace
- Add and manage study topics.
- Track topic completion.
- Schedule study sessions.
- View group members.

### 7. Feedback and Ratings
- Select study sessions.
- Rate sessions from 1 to 5 stars.
- Submit feedback comments.
- View submitted reviews and rating summaries.

## 🛠️ Technologies Used

| Technology | Purpose |
|---|---|
| HTML5 | Website structure |
| CSS3 | Styling and responsive design |
| JavaScript | Frontend functionality |
| Supabase | Database and authentication |
| PostgreSQL | Database management |
| Git & GitHub | Version control |
| Vercel | Website deployment |

## 🗄️ Database Structure

StudySync uses Supabase PostgreSQL with the following tables:

1. profiles
2. courses
3. student_courses
4. availability
5. goals
6. study_groups
7. group_members
8. invitations
9. topics
10. sessions
11. feedback

Row Level Security (RLS) policies are used to control database access.

## 📁 Project Structure

```text
StudySync/
│
├── index.html
├── login.html
├── register.html
├── reset-password.html
├── profile.html
├── dashboard.html
├── find-buddies.html
├── invitations.html
├── groups.html
├── workspace.html
├── feedback.html
│
├── css/
│   ├── style.css
│   ├── auth.css
│   ├── dashboard.css
│   ├── buddies.css
│   ├── invitations.css
│   └── feedback.css
│
├── js/
│   ├
