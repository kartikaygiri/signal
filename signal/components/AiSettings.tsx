"use client";
import { useState } from "react";
import { Button } from "@astryxdesign/core/Button";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl";
import { TextInput } from "@astryxdesign/core/TextInput";
import { MODELS } from "@/lib/insight";
import { useDesk } from "./Shell";

function Form({ close }: { close: () => void }) {
  const { aiKey, model, saveAi, shared } = useDesk();
  const [key, setKey] = useState(aiKey), [pick, setPick] = useState(model);
  const save = () => { saveAi(key.trim(), pick); close(); };
  return (
    <div className="ai-form">
      <p>{shared ? "Signal's AI is already on and needs nothing from you. If its free allowance runs out, or you want to choose the model, you can use your own key, which is free to make: " : "Signal can have Google's Gemini read a filing and explain it. It uses your own key, which is free to make: "}<a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener noreferrer">get a Gemini key</a>.</p>
      <TextInput type="password" label="Gemini API key" value={key} onChange={setKey} onEnter={save} width="100%" autoComplete="off" />
      <div><p className="label">Model</p><SegmentedControl label="Model" value={pick} onChange={setPick} layout="fill">{MODELS.map((m) => <SegmentedControlItem key={m.id} value={m.id} label={m.name} />)}</SegmentedControl></div>
      <p className="quiet">The key stays in this browser and goes only to Google, never to Signal. Don&apos;t save it on a shared computer. On Google&apos;s free plan, Google may use what is sent to improve its products; Signal sends only public filings and your questions.</p>
      <div className="acts"><Button variant="primary" label="Save" onClick={save} />{aiKey && <Button variant="ghost" label="Remove my key" onClick={() => { saveAi("", pick); close(); }} />}</div>
    </div>
  );
}
export default function AiSettings({ isOpen, onOpenChange }: { isOpen: boolean; onOpenChange: (v: boolean) => void }) {
  return <Dialog isOpen={isOpen} onOpenChange={onOpenChange} width={520} purpose="form"><DialogHeader title="AI settings" onOpenChange={onOpenChange} />{isOpen && <Form close={() => onOpenChange(false)} />}</Dialog>;
}
