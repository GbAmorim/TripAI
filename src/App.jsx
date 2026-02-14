import { BrowserRouter, Routes, Route } from "react-router-dom";
import { TripProvider } from "./context/TripContext";
import Home from "./pages/Home";
import CreateTrip from "./pages/CreateTrip"; // Nome do arquivo sem 'e' no final
import TripDetails from "./pages/TripDetails";

function App() {
    return (
        <TripProvider>
            <BrowserRouter>
                <div className="max-w-md mx-auto min-h-screen bg-gray-50 font-sans">
                    <Routes>
                        <Route path="/" element={<Home />} />
                        <Route path="/criar" element={<CreateTrip />} />
                        {/* A rota aqui é /viagem/:id */}
                        <Route path="/viagem/:id" element={<TripDetails />} />
                    </Routes>
                </div>
            </BrowserRouter>
        </TripProvider>
    );
}

export default App;
