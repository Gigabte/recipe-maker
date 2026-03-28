-- Run this in your Supabase SQL Editor to create the recipes table

create table public.recipes (
  id uuid default gen_random_uuid() primary key,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  name text not null,
  chapter text not null,
  brief text not null,
  ingredients jsonb not null default '[]'::jsonb,
  steps jsonb not null default '[]'::jsonb,
  "photoPrompt" text not null,
  "cookingTime" text not null,
  "recipeYield" text not null,
  "prepTime" text not null
);

-- Note: In the codebase the variable is \`yield\`, but 'yield' is a reserved word so it's \`recipeYield\` in DB.
