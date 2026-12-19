# Raspberry Pi next steps

Goal: make the Pi safe and easy to reach, then get it ready for the Hub server and Notion sync.
Safari and Mac Terminal only. The Pi stays unplugged from the wall system for now.

## Part 1: Log in and check

1. Plug in the Pi power supply and wait 2 minutes.
2. Open **Terminal** on the Mac (Cmd + Space, type Terminal, press Enter).
3. Type `ssh jasmine@home.local` and press Enter. Type your password.
4. You are in when the line starts with `jasmine@home:~ $`.
5. Type `df -h /` and press Enter. Check there is free space.
6. Type `vcgencmd measure_temp` and press Enter. Under 60 is fine.

## Part 2: Updates and safety

7. Type `sudo apt update && sudo apt full-upgrade -y` and press Enter.
8. Type `sudo apt install -y git curl ufw unattended-upgrades` and press Enter.
9. Type `sudo dpkg-reconfigure -plow unattended-upgrades`, press Enter, choose **Yes**.
10. Allow SSH through the firewall: type `sudo ufw allow 22/tcp` and press Enter.
11. Type `sudo ufw enable`, press Enter, type `y`, press Enter.
12. Type `sudo timedatectl set-timezone Europe/London` and press Enter.

## Part 3: Log in without typing the password

13. Open a second Terminal window on the Mac (Cmd + N). Do not log in to the Pi in this one.
14. Type `ls ~/.ssh/id_ed25519.pub` and press Enter. If it says "No such file", type `ssh-keygen -t ed25519` and press Enter three times.
15. Type `ssh-copy-id jasmine@home.local` and press Enter. Type your password once.
16. Type `ssh jasmine@home.local`. It should log in with no password.

## Part 4: Install Node (for the Hub server)

17. On the Pi, type `curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -` and press Enter.
18. Type `sudo apt install -y nodejs` and press Enter.
19. Type `node -v` and press Enter. It should show a version starting `v22`.

## Part 5: First step of moving the Hub server

20. Type `mkdir -p ~/hub ~/notion-sync` and press Enter. These are the homes for the Hub server and the Notion sync.
21. On the Mac, find where the Hub server folder lives now (the folder you run it from). Do not move anything yet.
22. Write down in Notion, in your own page (not the shared "flat" page): the folder name, the command you use to start it, and any file ending `.env` or holding keys.
23. Send that note to Claude in the project chat. Do not paste the keys themselves.
24. Claude will then write the copy and service steps, and you will keep the keys on the Pi only.

## If something goes wrong

- `home.local` not found: wait 2 minutes, check the Mac is on the same Wi-Fi, try again.
- Locked out after the firewall step: unplug the Pi, put the card in the Mac, and redo day one.
- Password asked again at step 16: repeat step 15.

Next: copy the Hub server and Notion sync across, run them as services that start on boot, and point the tablet at the Pi.
