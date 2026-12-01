# PharmaTabs — How I set up my medicine cabinet and sync my devices

I use PharmaTabs to manage medicine lists for different people. I host the website on **Cloudflare Pages** and use a **Cloudflare Worker** to keep my laptop and phone in sync. I only need Ubuntu and Node.js for the initial setup. After that, I can use the website from a regular browser on any paired device.

## 1. Publish my website on Cloudflare Pages

1. I extract `PharmaTabs.zip` on my laptop.
2. I open the extracted folder and check that `index.html` is beside the `css`, `js`, and `assets` folders.
3. I deploy the website files to Cloudflare Pages, keeping that folder structure.
4. I save the **`.pages.dev` URL**. This is the website link I open on my laptop and phone and share with my family.

I keep the `backend` folder on my laptop for Step 5. Uploading the website to Pages completes the frontend setup. The shared cabinet starts working after I deploy the backend and pair my devices.

## 2. Back up my existing medicines

1. On my laptop, I open my `.pages.dev` website in the browser where I entered my medicines.
2. I check that the people and medicine lists look correct.
3. I click **Devices → Export backup**.
4. I save the downloaded `PharmaTabs-YYYY-MM-DD.json` file somewhere private. It contains my cabinet records, so I keep it out of my public website files.

## 3. Install Node.js on Ubuntu

I press **Ctrl + Alt + T** to open Terminal. I install Node Version Manager using:

```bash
wget -qO- https://raw.githubusercontent.com/nvm-sh/nvm/v0.41.0/install.sh | bash
```

I load it in the same terminal and install the long-term support version of Node.js:

```bash
source ~/.bashrc
nvm install --lts
```

I check the installation:

```bash
node -v
npm -v
```

When both commands print version numbers, I continue. If Node.js and npm are already installed and up to date, I skip this step.

## 4. Sign in to Cloudflare from the backend folder

1. In Ubuntu **Files**, I open the extracted `backend` folder.
2. I check that it contains **`worker.mjs`** and **`wrangler.toml`**.
3. I right-click an empty space in that folder and select **Open in Terminal**.
4. I run:

```bash
npx wrangler@4 login
```

If npm asks **“Ok to proceed?”**, I type `y` and press **Enter**. When the browser opens, I sign in to the same Cloudflare account I used for the website and click **Allow**. I keep this terminal open for the next two steps.

## 5. Deploy my sync service

From the same `backend` folder, I run:

```bash
npx wrangler@4 deploy
```

If Cloudflare asks me to create a `workers.dev` subdomain, I follow the prompts. When deployment finishes, I copy the **exact HTTPS URL printed in the terminal**.

I keep these two addresses handy:

| Address | How I use it |
|---|---|
| **Pages URL** ending in `.pages.dev` | I open this in my browser to use PharmaTabs. |
| **Worker URL** ending in `.workers.dev` | I paste this into **Your sync service HTTPS URL** when connecting a device. |

## 6. Set my pairing key and sync admin password

First, I generate a private pairing key:

```bash
openssl rand -hex 32
```

I save the full 64-character result in my password manager under **PharmaTabs pairing key**. Then I run:

```bash
npx wrangler@4 secret put PAIRING_KEY
```

When prompted, I paste the key using **Ctrl + Shift + V** and press **Enter**. The terminal may hide the value as I paste it.

Next, I set the password for editing the shared cabinet:

```bash
npx wrangler@4 secret put ADMIN_PASSWORD
```

At the prompt, I enter my chosen **sync admin password** and press **Enter**. I keep the actual values out of this README and my repository.

| Credential | When I use it |
|---|---|
| **Original website admin password** | To unlock editing on an unpaired browser and open its connection form. |
| **Private pairing key** | To give a browser access to my shared cabinet. The browser remembers it after pairing. |
| **Sync admin password** | To complete pairing and to unlock editing once the device is connected. |

## 7. Connect my laptop first

I connect the device containing the medicine list I want to share **first**. Its records become the starting copy when the sync service is empty.

1. On my laptop, I open my **Pages URL** and check the medicine list.
2. I click **Devices → Connect a device**.
3. If prompted, I unlock local Admin mode with my **original website admin password**.
4. I fill in the form:

   | Form field | What I enter |
   |---|---|
   | **Your sync service HTTPS URL** | The exact Worker URL printed in Step 5. The app adds `/cabinet` automatically. |
   | **Private device pairing key** | The key I saved in Step 6. |
   | **Sync admin password** | The password I set with `ADMIN_PASSWORD`. |

5. I click **Connect** and check that the site shows **Synced** and my medicines are visible.

## 8. Connect my phone or a family member’s device

1. On the phone, I open the same **Pages URL** in a regular browser tab.
2. I tap **Devices → Connect a device** and unlock local Admin mode if prompted.
3. I enter the **same working Worker URL, pairing key, and sync admin password** I used on my laptop.
4. I tap **Connect**, wait for **Synced**, and open my profile to check the medicine list.

I only pair each browser once, as long as it keeps its site data. I follow the same steps for another phone or laptop. Family members can use the website without installing Node.js or signing in to my Cloudflare account.

**Sharing access:** Sending the Pages link alone lets someone open the website. Pairing their browser gives them access to the shared cabinet. Anyone who also has the sync admin password can add, edit, or delete people, medicines, and contacts across the entire cabinet.

## 9. Test that changes sync both ways

1. **On my laptop**, I unlock **Admin mode**, click **＋ Add person**, and create a temporary person named `Sync Test`.
2. **On my phone**, I open **All people** and keep the page visible with any dialogs closed. `Sync Test` should appear within about **15 seconds**.
3. **On my phone**, I open `Sync Test`, unlock **Admin mode**, tap **＋**, and save a medicine named `Test item`.
4. **On my laptop**, I open `Sync Test` and check that `Test item` appears.
5. Once both changes appear, I delete the temporary `Sync Test` person. Its test medicine is removed from the shared cabinet too.

I use a temporary person for this test so I can check syncing without changing anyone’s real medicines.

## 10. Understand where my changes are saved

| What the website shows | Where my changes go |
|---|---|
| **This device** | I can unlock local Admin mode and add medicines. They stay in that browser on that device. |
| **Synced** | My saved changes go to the shared cabinet. Other paired devices see them when they check for updates. |
| **Sync unavailable** | The browser is paired, but it cannot reach the service. I restore the connection before saving edits. |

If I pair a browser after the shared cabinet already exists, it opens the existing shared records. Its earlier local medicines stay separate and reappear if I disconnect. **They do not merge automatically.**

For a manual transfer, I use **Devices → Export backup** on the source device and **Devices → Restore backup** on the destination. Restoring replaces the destination cabinet, so I export a copy first if I want to keep its current records.

## 11. Change my key or password later

**To change the pairing key**, I open Terminal in the `backend` folder and run:

```bash
npx wrangler@4 secret put PAIRING_KEY
```

I enter a new random key or a long, private passphrase made from several unrelated words. Then, on each paired browser, I choose **Devices → Disconnect this device** and reconnect using the new key. My shared medicines stay on the server.

**To change only the sync admin password**, I run:

```bash
npx wrangler@4 secret put ADMIN_PASSWORD
```

I enter the new password. My devices stay paired. If Admin mode is already open, I lock it and unlock it again with the new password. This changes the shared cabinet password. The original local website password stays the same.

## 12. Fix a connection error

| What I see | What I check |
|---|---|
| **Could not reach this cabinet (404)** | I copy the exact Worker URL from the output of `npx wrangler@4 deploy` and paste it into the connection form. Guessing the Worker name caused this error during my setup. |
| **Access denied** | I check that I entered the pairing key and sync admin password belonging to that Worker. |
| **A new phone shows only the example medicines** | I open **Devices → Connect a device** and pair that browser with my shared cabinet. |
| **A change has not appeared yet** | I check that both devices show **Synced**, close open dialogs, and leave the receiving page visible for about 15 seconds. |
