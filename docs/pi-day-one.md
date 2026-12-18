# Raspberry Pi day one

Goal: get the Pi on your Wi-Fi and reachable from your Mac, ready to run the Hub server and Notion sync later.
Use Safari for any web page. Nothing here needs Chrome.

You need: the Pi, its power supply, a microSD card, a card reader for the Mac, and your Wi-Fi name and password.

## Part 1: Put the system on the card (Mac)

1. Open Safari and go to raspberrypi.com/software.
2. Click **Download for macOS**.
3. Open the downloaded file and drag **Raspberry Pi Imager** into Applications.
4. Put the microSD card into the card reader and plug it into the Mac.
5. Open **Raspberry Pi Imager**.
6. Under **Raspberry Pi Device**, choose the model printed on your Pi.
7. Under **Operating System**, choose **Raspberry Pi OS (other)**, then **Raspberry Pi OS Lite (64-bit)**.
8. Under **Storage**, choose your microSD card. Check the size matches. Everything on it will be erased.
9. Click **Next**, then **Edit Settings** (it may say "Edit settings" or show a cog).
10. On the General tab, set hostname to `home`.
11. Set username to `jasmine` and choose a password. Write the password down somewhere safe. Do not put it in Notion pages that are shared.
12. Tick **Configure wireless LAN**. Type your Wi-Fi name and password. Set the country to GB.
13. Set the time zone to Europe/London and the keyboard to gb.
14. Open the Services tab. Tick **Enable SSH** and choose **Use password authentication**.
15. Click **Save**, then **Yes**, then **Yes** again to start writing.
16. Wait until it says the write is finished, then click **Continue** and remove the card.

## Part 2: Start the Pi

17. Put the microSD card into the Pi (slot on the underside).
18. Plug in the power supply. Do not connect anything else yet.
19. Wait 3 minutes for the first start. The green light flickers, then settles.

## Part 3: Connect from the Mac

20. Open **Terminal** on the Mac (press Cmd + Space, type Terminal, press Enter).
21. Type this, then press Enter:
    `ssh jasmine@home.local`
22. If it asks "Are you sure you want to continue connecting", type `yes` and press Enter.
23. Type the password you chose in step 11 (nothing shows as you type) and press Enter.
24. You are in when the line starts with `jasmine@home:~ $`.

## Part 4: First update

25. Type `sudo apt update && sudo apt full-upgrade -y` and press Enter. Wait for it to finish (a few minutes).
26. Type `sudo reboot` and press Enter. The connection closes.
27. Wait 1 minute, then repeat steps 21 to 23 to log back in.

## Part 5: Check it works

28. Type `hostname` and press Enter. It should say `home`.
29. Type `uname -m` and press Enter. It should say `aarch64` (64-bit).
30. Type `ping -c 2 notion.so` and press Enter. You should see replies, not errors.

## If it does not connect

- `home.local` not found: wait another 2 minutes, make sure the Mac is on the same Wi-Fi, then try again.
- Still not found: open your router page in Safari and look for a device called `home` to get its address, then use `ssh jasmine@<that address>`.
- Wrong Wi-Fi details: put the card back in the Mac and redo Part 1.

---

## Summary

**Done:** Step-by-step guide for flashing Pi OS Lite 64-bit (hostname home, user jasmine, SSH on, Wi-Fi), first boot, SSH from the Mac, update and checks.

**Test:** Step 28 to 30 pass: hostname `home`, `aarch64`, ping works.

**Not done:** Nothing was flashed or connected. Not covered yet: moving the Hub server and Notion sync onto the Pi, passwordless SSH key, static address, tablet access, local AI.

**Questions:** Which Pi model is it (needs Pi 3 or later for 64-bit)? Is there an Ethernet cable near the router as a fallback? Wall hub still has no plug socket nearby: where will the Pi live?

**Next:** Part 2 guide: install Node, copy the Hub server and Notion sync, run them as services, point the tablet at the Pi.
