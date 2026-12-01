# The Hobby Advantage website: setup guide

This folder is your whole website. It runs for free:

- **GitHub Pages** shows the website.
- **A Google Sheet** stores newsletter subscribers and consulting inquiries.
- **Gmail** sends the welcome email, inquiry alerts and your newsletters.

```
hobby-advantage-site/
├── index.html              the page
├── app.js                  the hobby picker and the two forms
├── img/                    logo, book, photos
├── .nojekyll               tells GitHub to serve the files as they are
├── SETUP.md                this guide
└── google-apps-script/
    └── Code.gs             the script that runs inside your Google Sheet
```

Do the parts in order. Part 1 takes about 10 minutes.

---

## Part 1: Connect the forms to a Google Sheet

1. Go to **sheets.google.com** and create a blank spreadsheet. Name it **The Hobby Advantage – Website**.
2. In the sheet, open **Extensions → Apps Script**. A code editor opens in a new tab.
3. Delete everything in the editor, then copy the whole contents of `google-apps-script/Code.gs` and paste it in.
4. At the top, in the `CONFIG` block, fill in:
   - `siteUrl`: your website address (use the GitHub address from Part 2 for now, and change it once your domain is live).
   - `mailingAddress`: a postal address or PO box. The law requires it at the bottom of every newsletter.
   - `notifyEmail`: optional. Leave it empty to receive inquiry alerts at the Google account you're using.
5. Click **Save** (the disk icon).
6. In the function menu next to **Run**, choose **setup**, then click **Run**.
   Google asks for permission. Click **Review permissions**, choose your account, then **Advanced → Go to project (unsafe)** → **Allow**.
   That warning appears for any script you write yourself; it's your own code in your own account.
   When it finishes, your sheet has three tabs: **Subscribers**, **Unsubscribed** and **Inquiries**.
7. Click **Deploy → New deployment**. Click the gear icon and pick **Web app**. Set:
   - Description: `Website forms`
   - Execute as: **Me**
   - Who has access: **Anyone**

   Click **Deploy** and copy the **Web app URL** (it ends in `/exec`).
8. Open `app.js` and find this line near the bottom:
   ```js
   const FORM_ENDPOINT = "PASTE_YOUR_APPS_SCRIPT_WEB_APP_URL_HERE";
   ```
   Replace the text between the quotes with your Web app URL and save.

> **If you change Code.gs later:** use **Deploy → Manage deployments → Edit (pencil) → Version: New version → Deploy**.
> This keeps the same URL, so `app.js` doesn't need to change.

---

## Part 2: Put the site on GitHub Pages

1. Create a free account at **github.com** if you don't have one.
2. Click **+ → New repository**. Name it, for example, `hobby-advantage`. Choose **Public**. Click **Create repository**.
3. On the new repository page, click **uploading an existing file**.
4. Open the `hobby-advantage-site` folder on your computer, select **everything inside it** (including the `img` and `google-apps-script` folders), and drag it into the browser. Click **Commit changes**.
   On a Mac, `.nojekyll` is hidden: press **Cmd + Shift + .** in Finder to show it so it's included.
5. Go to **Settings → Pages**. Under **Build and deployment**, choose **Deploy from a branch**, branch **main**, folder **/ (root)**, then **Save**.
6. After a minute or two, the page shows your address, such as `https://yourname.github.io/hobby-advantage/`.

---

## Part 3: Connect your domain

1. In GitHub, go to **Settings → Pages → Custom domain**, type your domain (for example `weltonbarbosa.com`) and click **Save**.
2. At the company where you bought the domain (GoDaddy, Namecheap, Google Domains and so on), open the **DNS settings** and add:

   | Type  | Name | Value                  |
   |-------|------|------------------------|
   | A     | @    | 185.199.108.153        |
   | A     | @    | 185.199.109.153        |
   | A     | @    | 185.199.110.153        |
   | A     | @    | 185.199.111.153        |
   | CNAME | www  | `yourname.github.io`   |

   Remove any other A record for `@` that points somewhere else.
3. Wait for GitHub to confirm the domain (from minutes up to a day), then tick **Enforce HTTPS**.
4. Update `siteUrl` in the Apps Script `CONFIG` block to the new domain, then publish a new version (see the note at the end of Part 1).

---

## Part 4: Test everything

1. Open your website, join the launch list with your own email, and tick the box.
   - The form says "You're on the list!"
   - A new row appears in **Subscribers**.
   - A welcome email arrives with an **Unsubscribe** link at the bottom.
2. Click **Unsubscribe** in that email. The page confirms it, and your row moves to **Unsubscribed**.
3. Send a test consulting inquiry. It appears in **Inquiries**, and an alert reaches your inbox. Click **Reply** in the alert to answer the person directly.

---

## Sending a newsletter

1. In Gmail, write a new email and save it as a **draft**. Start the subject with `NEWSLETTER:`, for example
   `NEWSLETTER: The Hobby Advantage launches in March`. Leave the "To" field empty.
   Your name, mailing address and the personal unsubscribe link are added automatically at the bottom.
2. Open your Google Sheet. A **Newsletter** menu appears at the top (reload the sheet if you don't see it).
3. Click **Newsletter → Send a test to myself** and check how it looks.
4. Click **Newsletter → Send newsletter to all subscribers** and confirm.

Good to know:

- **Daily limit:** a free Gmail account can send about 100 emails a day (Google Workspace about 1,500). If your list is bigger, the script sends as many as it can, and you run it again the next day to reach the rest. Nobody gets the same newsletter twice: the **Last newsletter sent** column keeps track.
- **Images:** pictures pasted into the draft may not come through. Link to images hosted online instead (for example, ones in your site's `img` folder).
- **Unsubscribes are automatic.** When someone clicks the link, they leave **Subscribers** immediately and won't receive the next newsletter. They're kept in **Unsubscribed** as a record that you honored their request. If they sign up again later, they move back.
- **When the list grows past a few hundred**, consider a free mailing tool such as MailerLite (free up to 1,000 subscribers). You can import the **Subscribers** tab as a CSV.

---

## Changing the website later

Edit the files, then in your GitHub repository click **Add file → Upload files** and drag in the changed files. They replace the old ones, and the site updates in a minute or two.
