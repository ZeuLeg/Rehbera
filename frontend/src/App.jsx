import CameraStream from './components/CameraStream';

function App() {
  return (
    <div className="min-h-screen bg-gray-950 text-white p-6 flex flex-col items-center font-sans">
      <header className="mb-8 text-center space-y-2">
        <h1 className="text-5xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-teal-400 to-emerald-500 tracking-tight">
          Rehbera
        </h1>
        <p className="text-gray-400 text-lg font-medium">
          Zetora Team • AI Rehabilitation Assistant
        </p>
      </header>
      
      <main className="w-full flex justify-center">
        {/* Camera Component */}
        <CameraStream />
      </main>
    </div>
  );
}

export default App;