# 🎨 OpenDraw

**OpenDraw** is a zero-friction, local-network-first collaborative whiteboard. Designed for instant collaboration in physical spaces—classrooms, workshops, and hackathons—OpenDraw allows anyone on the same WiFi to join a shared infinite canvas in seconds.

---

## 📺 Demo

Check out the demo video on YouTube:
[Watch Demo](https://www.youtube.com/watch?v=twu04e8eWbA)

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

## 📂 Project Structure

- `/website`: The core OpenDraw application.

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

## 🔗 Connect

Stay updated and follow the journey:

- **X (Twitter):** [@imshreekumar](https://x.com/imshreekumar)

---

## 📄 License

This project is licensed under the **AGPL-3.0**. See the [LICENSE](LICENSE) file for details.
