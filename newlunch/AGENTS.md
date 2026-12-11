# Agent & Engineering Guidelines (AGENTS.md)

## 🎯 Core Philosophy: "Simple as Butter, Fast as Lightning"
- **Zero Bloat / No Over-Engineering**: Write clean, concise, readable code. Avoid unnecessary abstractions, boilerplate, and deeply nested wrappers.
- **Modular Component Architecture**: Every reusable element lives in `src/components/ui/` with clear, independent responsibilities.
- **Performance First**: Uncontrolled inputs, direct state reads, tree-shakeable icons, and sub-millisecond Vite HMR.

---

## 📁 Project Structure

```text
src/
├── app/                  # Redux store & typed hooks
│   ├── hooks.ts          # useAppDispatch, useAppSelector
│   └── store.ts          # configureStore setup
├── components/
│   ├── home/             # Modular Product Hunt feed components (Header, Sidebar, ProductRow, etc.)
│   ├── product/          # Modular Product detail components (ProductHeader, MediaGallery, Comments, SubNav)
│   ├── layout/           # AppLayout
│   └── ui/               # Modular UI kit primitives (Button, Card, Badge, Dialog, etc.)
├── features/             # Redux slices
│   └── theme/themeSlice.ts # Pure Dark theme slice with persistence
├── lib/                  # Shared utilities (cn helper)
├── pages/                # Page views (HomePage.tsx, ProductDetailPage.tsx)
├── providers/            # Context & Query providers (QueryProvider.tsx)
├── router/               # React Router configuration (AppRouter.tsx)
├── services/             # Axios API clients & endpoints (apiClient.ts)
├── App.tsx               # Root application entry
└── main.tsx              # DOM mounting & StrictMode
```

---

## 🛠️ Design Rules for AI Agents & Developers

1. **Creating Components**:
   - Always place atomic/reusable UI elements into `src/components/ui/<component-name>.tsx`.
   - Use `cn()` from `@/lib/utils` for merging Tailwind CSS classes.
   - Use `class-variance-authority` (cva) for variants where needed.

2. **State Management**:
   - **Local Component State**: Use standard `useState` / `useReducer` for UI toggles and local fields.
   - **Global Synchronous State**: Add slices to `src/features/<feature>/<feature>Slice.ts` and register in `src/app/store.ts`.
   - **Server Cache & Async Data**: Use `@tanstack/react-query` via `useQuery` / `useMutation` with `apiClient.ts`.

3. **Routing**:
   - Define all new routes cleanly in `src/router/AppRouter.tsx`.

4. **Icons**:
   - Import icons on-demand from `lucide-react`, `@tabler/icons-react`, `react-icons`, or `@radix-ui/react-icons`.

5. **Aesthetics**:
   - Dark theme palette by default (`#0b0f19` background with subtle borders and glowing accents).
   - Use `sonner` for fast, lightweight toast notifications (`toast.success(...)`).
