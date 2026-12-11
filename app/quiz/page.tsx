import { Suspense } from "react";
import QuizRunner from "../components/QuizRunner";
import Titlebar from "../components/Titlebar";

export default function QuizPage() {
  return (
    <main>
      <Titlebar />
      {/* useSearchParams needs a Suspense boundary */}
      <Suspense fallback={null}>
        <QuizRunner />
      </Suspense>
    </main>
  );
}