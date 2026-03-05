import { useState, useEffect } from 'react';
import { Card } from './ui/card';
import { Slider } from './ui/slider';
import { Checkbox } from './ui/checkbox';
import { Label } from './ui/label';
import { Lightbulb } from 'lucide-react';

interface ThinkingGuidanceProps {
  onConfidenceChange: (value: number) => void;
  onGuidanceCheck: (guidance: string[]) => void;
  showIdlePrompt: boolean;
}

export default function ThinkingGuidance({
  onConfidenceChange,
  onGuidanceCheck,
  showIdlePrompt,
}: ThinkingGuidanceProps) {
  const [confidence, setConfidence] = useState(50);
  const [checkedGuidance, setCheckedGuidance] = useState<string[]>([]);

  const guidanceItems = [
    { id: 'evidence', label: '我已考虑了相关证据' },
    { id: 'reasoning', label: '我的判断依据充分' },
    { id: 'alternatives', label: '我考虑了其他可能性' },
    { id: 'limitations', label: '我意识到结论的局限性' },
  ];

  const handleConfidenceChange = (value: number[]) => {
    const newValue = value[0];
    setConfidence(newValue);
    onConfidenceChange(newValue / 100);
  };

  const handleGuidanceToggle = (itemId: string) => {
    const newChecked = checkedGuidance.includes(itemId)
      ? checkedGuidance.filter((id) => id !== itemId)
      : [...checkedGuidance, itemId];
    setCheckedGuidance(newChecked);
    onGuidanceCheck(newChecked);
  };

  useEffect(() => {
    // Reset when component mounts (new round)
    setConfidence(50);
    setCheckedGuidance([]);
  }, []);

  return (
    <div className="space-y-4">
      <Card className="p-4 bg-blue-50 border-blue-200">
        <div className="flex items-start gap-2 mb-3">
          <Lightbulb className="w-5 h-5 text-blue-600 mt-0.5 flex-shrink-0" />
          <div className="flex-1">
            <h3 className="font-semibold text-blue-900 mb-1">思考引导</h3>
            <p className="text-sm text-blue-700">
              这些提示可帮助您更全面地表达思维过程
            </p>
          </div>
        </div>

        <div className="space-y-3">
          {guidanceItems.map((item) => (
            <div key={item.id} className="flex items-center gap-2">
              <Checkbox
                id={item.id}
                checked={checkedGuidance.includes(item.id)}
                onCheckedChange={() => handleGuidanceToggle(item.id)}
              />
              <Label
                htmlFor={item.id}
                className="text-sm font-normal text-gray-700 cursor-pointer"
              >
                {item.label}
              </Label>
            </div>
          ))}
        </div>

        <div className="mt-4 pt-4 border-t border-blue-200">
          <Label className="text-sm font-medium text-gray-700 mb-2 block">
            您对这个回答的信心程度：{confidence}%
          </Label>
          <Slider
            value={[confidence]}
            onValueChange={handleConfidenceChange}
            min={0}
            max={100}
            step={5}
            className="mt-2"
          />
          <div className="flex justify-between text-xs text-gray-500 mt-1">
            <span>完全不确定</span>
            <span>非常确定</span>
          </div>
        </div>
      </Card>

      {showIdlePrompt && (
        <Card className="p-4 bg-yellow-50 border-yellow-300">
          <p className="text-sm text-yellow-800">
            💭 提示：您可以先简单列出您的思考要点，然后再详细展开...
          </p>
        </Card>
      )}
    </div>
  );
}
