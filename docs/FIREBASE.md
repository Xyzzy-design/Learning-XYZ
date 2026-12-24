# Connect Learning-XYZ to Firebase

The app works locally until you configure it. Use a new project for this family. Do not change Tracker. Before connecting, save a progress file from **Settings → Save or restore progress** on each device with existing work. Use a nickname for the learner.

## Parent setup

1. Open the [Firebase console](https://console.firebase.google.com/) using your Google account. Create a separate project such as **Learning XYZ Family**. Analytics is optional and unnecessary here.
2. From **Project overview**, add a **Web** app (the angle bracket icon). Choose a nickname. Leave Firebase Hosting unchecked if offered, then click **Register app**. Copy the firebaseConfig object from the SDK screen and continue to the console. To retrieve it later, use Project settings. In **Project settings → General → Your apps → SDK setup and configuration → Config**, copy the web configuration object. The web configuration for learning-xyz-76352 is already set in [config/firebase-config.js](../config/firebase-config.js). Skip SDK install, import and initialization snippets. No service account, Admin SDK key, password or private token belongs in the repository.
3. Open **Security → Authentication**. Click **Get started** if prompted, then open **Sign-in method**. Enable **Email/Password** and click **Save**. Under **Users → Add user**, create one parent account. Copy its **User UID**. Keep the password private. Sign in with the parent email inside the app later.
4. Open **Databases & Storage → Firestore → Create database**. Use the **(default)** database, Standard edition, a location close to your family and production rules. In the **Rules** tab paste [config/firestore.rules](../config/firestore.rules). The parent UID is already set for learning-xyz-76352. Confirm it matches the parent account, then click **Publish**. The rule allows only your UID to access the single profile. Do not enable public or test access.
5. Publish the updated project folder, including config/firebase-config.js, js/core/cloud.js and the new SVGs, using your usual GitHub Pages deployment. Open the published HTTPS site online and accept the app update. The target repository’s usual project URL is [Learning-XYZ](https://xyzzy-design.github.io/Learning-XYZ/). Email/password sign-in does not use an OAuth redirect. If Firebase reports an unauthorized domain, check **Authentication → Settings → Authorized domains** for the site hostname.

## Connect in the right order

1. On the device with the progress you want to keep, open **Settings → Cloud Sync**, sign in and wait for **All progress synced**. If cloud progress already exists, review both summaries and export copies before replacing either one.
2. On the iPad, phone or laptop, open the same site or installed app. Sign in with the same parent account. Close Settings and return home. A new device loads the cloud save automatically. If both devices already have independent progress, choose which copy to keep. Safari and an installed home-screen app can have separate saves.
3. Confirm the pet, star balance and project list. Earn stars on the second device, return home, check sync, then verify on the first. Try another round offline, reconnect and check both devices. For a cold offline launch, reopen online if the Firebase libraries could not load. A confirmed upload does not guarantee a second device has downloaded it.
4. To check privacy, use the Firestore Rules Playground to test get on families/YOUR_UID/profiles/main. Your authenticated UID should succeed. A signed-out request or another UID must fail. Listing, deletion and other paths are denied.

## Recovery and limits

- The app syncs saved progress in one document. Sound and speech preferences stay on each device. A sign-out leaves local data and the recovery copy available to anyone who uses that browser. Use trusted devices.
- An incoming change waits until the home screen is visible with dialogs closed before reloading. Use one open tab per device. Cloud changes are checked on local saves, reconnect, returning to the app, and server updates.
- Independent edits and compatible star increments can merge. Concurrent spending, incompatible records or uncertain uploads may require choosing one whole save. Export both copies before choosing. The app does not merge separate profiles on first connection. **Download pre-sync backup** retrieves the most recent local copy saved before a download. Keep independent files as well. Importing a file while linked can replace cloud data.
- The app stops uploads above 900,000 UTF-8 bytes. Export a file if sync is paused. If access is denied, verify the project, database, parent UID and published rules. A private browsing session or insufficient browser storage can also prevent saving.
- Review [Firebase web setup](https://firebase.google.com/docs/web/setup), [email and password authentication](https://firebase.google.com/docs/auth/web/password-auth), [Firestore setup](https://firebase.google.com/docs/firestore/quickstart) and [rule conditions](https://firebase.google.com/docs/firestore/security/rules-conditions).
