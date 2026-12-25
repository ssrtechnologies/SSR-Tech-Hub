# SSR OS guide: login screen and hour counting for the office computers

## The short answer

**Do not write an operating system.** Windows and Linux took thousands of engineers many years. Nobody at an
institute needs that. What you described is a **lock app** on top of a normal operating system:

- It covers the screen until someone logs in.
- It counts the hours, warns before the end, and restarts the computer.
- It shows the SSR logo and colours.

That app is ready to try in the folder `lab-client`. The hours are counted by our website, not by the computer,
so changing the computer's clock gives no free time.

## What works today

| You asked for | How it works |
|---|---|
| Separate logins | Rent by hour, Student, Faculty and Admin |
| PIN login | Renters type the 8-digit card number and their 6-digit PIN |
| Hours go down | 200 hours, work 3 hours, 197 stay on the card |
| Alert before the end | At 30 minutes and again at 10 minutes |
| Close within 15 seconds | A full-screen countdown from 15, then the computer restarts |
| All computers in one network | Each one is paired with the website. **Admin > Hour plans and PCs** shows who is on which |
| Power cut | Counting stops about 3 minutes after the computer goes silent |
| No internet | The screen locks after about 2½ minutes, because time cannot be counted |

Only renters are counted. Students of a course, faculty and admins are not.

## Try it in 10 minutes

You need the website running and [Node.js](https://nodejs.org) on the test computer.

1. In **Admin > Hour plans and PCs**, press **Add computer** and note the setup code.
2. Open `https://YOUR-SITE/lab` in a browser and type the code. This is the practice view: you can see every
   screen, but it cannot lock the computer.
3. For the real app, open `lab-client/config.json` and set `siteUrl` to your website.
4. In a terminal inside `lab-client`:

```bash
npm install
npm start -- --practice
```

Practice mode shows everything but never restarts the computer. Without `--practice` it really locks and
restarts, so save your work first. To close the locked app, log in as **Admin** and press **Close lock app**.

`whenTimeIsOver` and `whenSomeoneLogsOut` in `config.json` can be `restart`, `shutdown` or `lock`.

## Which operating system under it?

This is the main decision, and it depends on **what renters will do**.

| | Linux (Ubuntu) | Windows |
|---|---|---|
| Good for | Coding, browsing, Google Docs, LibreOffice, web apps | MS Office, Photoshop, Tally, AutoCAD |
| Licence cost | Free | A licence for each computer |
| Renting by the hour | Allowed | **Needs extra rental rights from Microsoft** |
| SSR name and look | Full: start-up logo, wallpaper, login | Wallpaper and lock app |
| Hard to escape the lock | Strong, when the app is the whole session | Weaker on normal editions. The strongest lock needs Enterprise or Education |

**Rent and Windows.** A normal Windows or Office licence does not allow renting the computer to outsiders.
Microsoft sells extra *Rental Rights* for this. Its page also says they cannot be used with **Windows Enterprise**,
the edition that has the strongest lock. So with Windows you may have to choose between a legal rental and a strong
lock. Ask a Microsoft licensing partner in writing before you advertise. Read:
https://www.microsoft.com/en-us/licensing/product-licensing/rental-rights

**Advice:** start with Ubuntu on the rental computers. Keep Windows for classroom computers, or for one or two
rental computers after the licence question is answered.

## The plan, in four steps

**Step 1. One test computer (1 to 2 days).** Install Ubuntu LTS on one spare computer. Run the lock app on it for
a week and let your own team try to escape from it. Write down every way out that they find.

**Step 2. Make it a real kiosk (about 1 week).** On that computer:
- Create a user named `ssrlab` that is not an administrator, and make it log in by itself.
- Start the SSR Lab app at login, and restart it if it stops.
- Turn off the shortcuts that open a terminal, a new login or another user.
- Empty the home folder at every start, so one renter never sees the files of the last one.
- Set a BIOS password and turn off starting from USB drives.
- Add the SSR logo to the start screen and wallpaper.

**Step 3. Copy it to all computers (1 day).** Save the finished computer as one disk image with Clonezilla. Copy it
to the others, and pair each one with its own setup code. That image is your **SSR OS**.

**Step 4. Look after it.** Install security updates every month on the test computer first, then on the rest.

## What the starter app does not do yet

- It was tested on Linux with a virtual screen. It has **not** been tested on a real Windows computer.
- An app alone cannot block Ctrl+Alt+Del on Windows. Windows Enterprise and Education have *Shell
  Launcher* for this, but see the rental rule above.
- Building the installers (`npm run build:windows`, `npm run build:linux`) must be done and tested on each system.

## Rules worth deciding before you advertise

- **Check India's cyber café rules.** The *Information Technology (Guidelines for Cyber Cafe) Rules, 2011* ask
  places that offer computers and internet to the public to register, check each user's identity, and keep a log
  for one year. Hour rental may fall under them. Ask a lawyer or the local police cyber cell before you start.
  **Admin > Hour plans and PCs > Download usage log** gives name, phone, computer, login and logout time. The rules
  also list address, gender and ID details, so note those at the desk.
- Decide what is not allowed, and show it on the wall and in the Terms page.
- Tell renters to save files to their own drive. Files on the computer are deleted.
