import { Link } from "react-router-dom";
import { Button } from "../components/ui";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-md py-20 text-center">
      <div className="text-6xl font-bold text-zinc-200 dark:text-zinc-800">404</div>
      <h1 className="mt-4 text-xl font-semibold">This page isn't here</h1>
      <p className="mt-2 text-zinc-500">It may have moved in version 3. Search with Ctrl K, or start from the home page.</p>
      <Link to="/"><Button variant="primary" className="mt-6">Go home</Button></Link>
    </div>
  );
}
