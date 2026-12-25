# Setup guide: Firebase, email and going live

Do the steps in this order. After each one, run `npm run check`. It tests your real settings and tells you
what to fix. It never shows a password or key.

**Where values go.** On your computer, copy `.env.example` to `.env` and fill it in. In AI Studio or any other
hosting, add the same names as **Secrets**. Never put a password or key in the code, in GitHub, or in a chat.

---

## 1. First admin

**On your computer:** stop the site with Ctrl+C and run `npm run admin`. Type the admin email and a new password of
10 characters or more. Then run `npm run dev`, press **Login**, choose **Admin** and log in. Forgot the password? Run
the same command again.

**On hosting without a terminal, such as AI Studio:** set `ADMIN_EMAIL` and `ADMIN_PASSWORD` as Secrets and start the
site. Log in, change the password on the Overview page, then delete `ADMIN_PASSWORD` from the Secrets. These two values
are used only once, to create the first admin.

After you connect Firebase in step 2, create the admin again, because the new database starts empty.

## 2. Firebase database

Firebase keeps students, courses, payments and results safe when the server restarts. AI Studio and Cloud Run
erase their own disk on every restart, so do this before any real student uses the site.

1. Open https://console.firebase.google.com and create a project, for example `ssr-tech-hub`. Use the
   institute's Google account, not a personal one.
2. Open **Firestore Database** and create a database. Choose production mode and a location in India, such as
   `asia-south1 (Mumbai)`. The location cannot be changed later.
3. Open the **Rules** tab, paste everything from the file `firestore.rules`, and publish. This stops anyone from
   reading the database directly. Only our server can.
4. Open **Project settings > Service accounts** and generate a new private key. A JSON file downloads.
5. Open the file, copy everything, and paste it as `FIREBASE_SERVICE_ACCOUNT_JSON`.
6. Run `npm run check`. You should see `OK  Firebase`.

Keep that JSON file private. Anyone who has it can read and change the whole database. If it leaks, delete the
key on the same page and create a new one.

> **Why not Firebase Authentication?** Our server already handles logins, three login types, sessions and
> password links, and it stores passwords in a protected form. Using both would mean two user lists to keep equal.

## 3. Email

The website sends: email confirmation, password links, payment receipts, the SSR Pass card and certificates.
All of them come from one sender account that you choose.

**With Gmail**

1. Choose the sender account. Use an institute account that two trusted people can open.
2. In that Google Account, turn on **2-Step Verification**. App passwords need it.
3. Open https://myaccount.google.com/apppasswords, type a name such as `SSR Tech Hub website`, and create it.
   Google shows 16 letters once.
4. Set these values:
   - `SMTP_USER` = the sender address
   - `SMTP_PASSWORD` = the 16 letters (spaces do not matter)
   - `SITE_URL` = your website address, for example `https://ssrtechhub.in`
5. Test it: `npm run check -- your-own-address@gmail.com`, or press **Send a test** in **Admin > Emails**.

If someone changes the Google password of the sender account, Google cancels the app password. Create a new one.

**Later, with your own domain**

An address such as `info@ssrtechhub.in` looks more professional and lands in spam less often. Any mail service
with SMTP works. Fill in `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD` and `MAIL_FROM`. Nothing in the
code changes.

**How "Forgot password" works**

1. The student presses **Forgot password?** and types the registered email.
2. The website sends a private link to that email. It works once, for one hour.
3. The student chooses a new password. It is saved in the database at once, and every old login is closed.

The page gives the same answer for unknown emails, so nobody can use it to find out who has an account.

## 4. Razorpay, in Test Mode first

1. In the Razorpay Dashboard, switch to **Test Mode** and create API keys.
2. Set `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET`.
3. Add a webhook to `https://YOUR-SITE/api/payments/webhook` with the events `payment.captured` and
   `order.paid`. Choose any long secret and set the same value in `RAZORPAY_WEBHOOK_SECRET`.
4. Buy a course with Razorpay's test card or test UPI and check that it opens.

## 5. Real money

Only after a test purchase works, the refund policy is approved, and Firebase is connected: use the live keys and
set `ALLOW_LIVE_PAYMENTS="true"`. The site refuses live keys until both are true.

## 6. Put the site online with Vercel

The project is ready for Vercel. The file `vercel.json` tells Vercel to publish the screens **and** run our server.

1. Do step 2 (Firebase) first. Vercel has no disk of its own, so the site cannot run there without Firebase.
2. Push the project to GitHub. Check on GitHub that there is **no `.env` file** and no Firebase key file.
3. In Vercel, open the project, then **Settings > Environment Variables**. Add these for *Production*:

| Name | Value | Needed |
|---|---|---|
| `FIREBASE_SERVICE_ACCOUNT_JSON` | Everything inside the Firebase key file | Always |
| `ADMIN_EMAIL` | The admin's email | First time |
| `ADMIN_PASSWORD` | 10 or more characters | First time |
| `SMTP_USER`, `SMTP_PASSWORD` | From step 3 | For emails |
| `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` | From step 4 | For payments |

4. Open **Deployments**, press the three dots on the newest one, and choose **Redeploy**. New values work only
   after a redeploy.
5. Open `https://YOUR-SITE/api/health`. It says `"status":"ok"` when everything is ready. Otherwise it tells you the
   next step.
6. Log in as admin, change the password on the Overview page, then delete `ADMIN_PASSWORD` in Vercel.

`SITE_URL` is not needed on Vercel. The site finds its own address, also after you connect your own domain.

If your computer and Vercel use the same Firebase key, they share one database: the same admin, students and courses.

**Good to know**
- Add videos as YouTube or Vimeo links. Vercel cannot keep uploaded video files.
- After 8 wrong passwords the login waits 15 minutes. On the live site a redeploy does not clear this.
- Vercel's free Hobby plan is for personal, non-commercial sites. An institute that sells courses needs Pro.

## 7. Google sign-in (optional)

Create an OAuth **Web client ID** in Google Cloud, add your site address under *Authorised JavaScript origins*,
and set `GOOGLE_CLIENT_ID`. Only students see the Google button.

---

## Your first course

1. **Admin > Courses > Add course.** Fill in the card: picture, category, title and descriptions.
2. **Add module.** Add chapters (videos), notes with definitions, activities, a quiz and the module exam.
   To save typing, use **Paste many questions**.
3. Repeat for each module, then add the **Final exam**.
4. **Prices and release.** The page lists what is missing. When it says *Ready to release*, set the price and turn
   on **Students can join and pay**.

**Videos.** Upload them to YouTube as *Unlisted*, or to Vimeo, and paste the link. Uploading files to the website
itself works only on a server that keeps its disk. A YouTube link can still be passed on by a buyer. Vimeo can
limit playback to your own website, so it protects paid videos better.

**Question limit.** If a module exam has 30 questions and *Questions asked* is 10, each student gets 10 random ones.

## Classroom exams

1. **Admin > People:** add the instructor with the login type *Faculty*.
2. **Admin > Classes:** add a batch and choose the instructor.
3. In the room, the instructor opens the batch and presses **Open exam**. A 6-digit code appears.
4. Students log in, open the exam and type the code. Results appear on the instructor's page by themselves.

## Certificates

Open **Admin > Certificates**. Enter who signs, upload the signature, and look at the sample.

The approval line and logo stay off until an admin fills in the approving body, the reference number and the
official logo, and confirms that written permission exists. Ask for the approval letter first and check that it
covers **these courses** and **use of the logo on certificates**.
