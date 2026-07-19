# Firebase setup for StudyBuddy

## 1. Create or select a Firebase project
Use the project already configured in the environment file:
- Project ID: studybuddy-ed46d

## 2. Enable Firebase services
Enable these products in the Firebase console:
- Authentication
- Firestore Database
- Storage

## 3. Firestore collections
Create the following collections in Firestore:
- documents
- study_guides
- flashcards
- quiz_attempts
- planner_events

Each document should include a userId field so the rules can scope data by the signed-in user.

## 4. Authentication providers
Enable at least:
- Email/password
- Google sign-in

## 5. Security rules
The app expects the rules in firestore.rules and storage.rules to be deployed.

## 6. Deploy rules
Run:
- firebase login
- firebase use studybuddy-ed46d
- firebase deploy --only firestore:rules,storage
