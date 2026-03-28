# Recipe Maker Pro

A premium, Apple-like web application for generating recipes effortlessly using AI. The application is built entirely for your personal recipe generation needs (without any login barriers) and features a fluid, intuitive UI.

## Features

- **Sleek UI:** High-quality, modern, light-themed user interface out of the box with clear inputs and visual hierarchy.
- **AI-Powered:** Mocked frontend implementation ready to integrate with OpenAI ChatGPT 5.4 APIs.
- **Chapter Based:** Option selector configured with customizable ebook chapters.
- **Recipe Generation Board:** Details include prep time, cook time, yield, ingredients, and stepped instructions.
- **Copy Utility:** Every ingredient, step, text, and Midjourney image prompt includes quick copy buttons.
- **Sidebar Integration:** Find all your generated recipes neatly tucked in the sidebar.

## Getting Started

1. Set up your Next.js workspace by running `npm install`.
2. Start the local server with `npm run dev`.
3. Open `http://localhost:3000` to interact with your local environment!

## Supabase & OpenAI Configuration (Next Steps)

- Update API routes within the App router architecture when connecting ChatGPT APIs.
- Hook into a Supabase dataset by inserting records within the `handleGenerate` mock function inside `src/app/page.tsx`.
