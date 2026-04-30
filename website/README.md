# 🎨 OpenDraw

**OpenDraw** is a zero-friction, local-network-first collaborative whiteboard. Designed for instant collaboration in physical spaces—classrooms, workshops, and hackathons—OpenDraw allows anyone on the same WiFi to join a shared infinite canvas in seconds.

![Next.js](https://img.shields.io/badge/Next.js-15-black?style=for-the-badge&logo=next.js)
![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?style=for-the-badge&logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma-2D3748?style=for-the-badge&logo=prisma&logoColor=white)

---

## ✨ Features

- 🚀 **Zero Friction:** No accounts, no cloud, no signups. Just open and draw.
- 📶 **LAN-First:** High-performance real-time collaboration that stays on your local network.
- 📱 **QR Join:** Host a room and broadcast a QR code for instant cross-device joining.
- 🖌️ **Rich Tools:** Pen, shapes, text, images, and more on an infinite canvas.
- 👥 **Presence:** Live cursors and participant indicators to see who's doing what.
- 💾 **Local Persistence:** Room state is saved locally using SQLite and Prisma.

---

## 🛠️ Tech Stack

- **Framework:** [Next.js 15](https://nextjs.org/) (App Router)
- **Canvas Engine:** [Konva](https://konvajs.org/) & [React-Konva](https://konvajs.org/docs/react/index.html)
- **Real-time Sync:** [Yjs](https://yjs.dev/) + [y-websocket](https://github.com/yjs/y-websocket) (CRDT-based conflict resolution)
- **Database:** [Prisma](https://www.prisma.io/) + [SQLite](https://sqlite.org/)
- **Styling:** [Tailwind CSS](https://tailwindcss.com/) + [shadcn/ui](https://ui.shadcn.com/)

---

## 🚀 Getting Started

### Prerequisites

- Node.js 20+ 
- npm or pnpm

### Setup

1. **Clone the repository:**
   ```bash
   git clone https://github.com/imshreekumarOPS/OpenDraw.git
   cd OpenDraw/website
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Initialize the database:**
   ```bash
   npx prisma migrate dev --name init
   ```

4. **Run the development server:**
   ```bash
   npm run dev
   ```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## 📖 Usage

1. **Create a Room:** Click "Create Room" on the home page.
2. **Invite Others:** Share the generated 6-character code or let them scan the QR code displayed in the room.
3. **Collaborate:** Start drawing! Everything is synced in real-time across all devices on the same WiFi.

---

## 🔗 Connect

Stay updated and follow the journey:

- **X (Twitter):** [@imshreekumar](https://x.com/imshreekumar)

---

## 📄 License

This project is licensed under the **AGPL-3.0**. See the [LICENSE](LICENSE) file for details (if available).
