# Connect the profile: anonymous answers and team reports

Uses a **new** Google Sheet, separate from the newsletter sheet. About 10 minutes.

1. Go to **sheets.new** and name the sheet **Profile answers**. Keep it private: do not share it.
2. Open **Extensions > Apps Script**. Delete everything in the editor, paste the whole of `google-apps-script/Profile.gs`, and click **Save**.
3. In the menu next to **Run**, choose **setup** and click **Run**. Google asks for permission: choose your account, then **Advanced > Go to project > Allow**.
   The sheet now has three tabs: **Answers**, **Team forms** and **Personal links**.
4. Click **Deploy > New deployment**, the gear icon, **Web app**. Set *Execute as* to **Me** and *Who has access* to **Anyone**. Click **Deploy** and copy the **Web app URL** (it ends in `/exec`).
5. Put that URL between the quotes after `const ENDPOINT=` in `assets/profile-data.js`, and upload the site.

If `Profile.gs` changes later: **Deploy > Manage deployments > pencil > New version > Deploy**. The URL stays the same.

## Good to know

- **What is stored with an answer:** the date, the 20 answers, the four scores, the profile, and which team form it belongs to. No name, email, IP address or time.
- **Who can see it:** only you can open the sheet. Team creators only ever receive totals, after their form has closed.
- **Reports are emailed** within about 5 minutes after a form closes. They count towards Gmail's daily limit of about 100 emails.
- **Deleting:** to remove a team's data, delete its rows in all three tabs (they share the same Form ID). Nothing is deleted automatically.
- **Settings** such as the smallest allowed group are at the top of `Profile.gs`.
