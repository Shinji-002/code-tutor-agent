import { useExtensionListener } from "./useExtensionApi";
import { ChatView } from "./ChatView";
import { InputBox } from "./InputBox";
import { SessionBar } from "./SessionBar";

export function App() {
  useExtensionListener();

  return (
    <div style={{ height: "100vh", display: "flex", flexDirection: "column" }}>
      <SessionBar />
      <ChatView />
      <InputBox />
    </div>
  );
}
