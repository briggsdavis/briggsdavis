import { RouterProvider } from "react-router"
import { router } from "@/app/router"
import VisitTracker from "@/components/visit-tracker"

const App = () => (
  <>
    <RouterProvider router={router} />
    <VisitTracker />
  </>
)

export default App
