import { useEffect, useState } from "react";
import api from "./services/api";

function App() {
  const [backendStatus, setBackendStatus] = useState("Checking...");

  useEffect(() => {
    api.get("/health")
      .then((response) => {
        setBackendStatus(response.data.status);
      })
      .catch(() => {
        setBackendStatus("Backend connection failed");
      });
  }, []);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center">
      <h1 className="text-3xl font-bold">
        Inventory and Billing System
      </h1>

      <p className="mt-4">
        Backend Status: {backendStatus}
      </p>
    </div>
  );
}

export default App;