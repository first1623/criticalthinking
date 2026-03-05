import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from './ui/dialog';
import { Button } from './ui/button';
import { Label } from './ui/label';
import { RadioGroup, RadioGroupItem } from './ui/radio-group';
import { Checkbox } from './ui/checkbox';
import { Textarea } from './ui/textarea';

export interface MetacognitiveData {
  satisfaction: string;
  basisUsed: string[];
  weaknessPerceived: string;
  improvementThoughts?: string;
}

interface MetacognitiveAssessmentProps {
  open: boolean;
  round: number;
  onComplete: (data: MetacognitiveData) => void;
}

export default function MetacognitiveAssessment({
  open,
  round,
  onComplete,
}: MetacognitiveAssessmentProps) {
  const [satisfaction, setSatisfaction] = useState('');
  const [basisUsed, setBasisUsed] = useState<string[]>([]);
  const [weakness, setWeakness] = useState('');
  const [improvement, setImprovement] = useState('');
  const [otherBasis, setOtherBasis] = useState('');

  const basisOptions = [
    { id: 'clues', label: '故事中给出的线索' },
    { id: 'experience', label: '个人经验/知识' },
    { id: 'logic', label: '逻辑推理' },
    { id: 'intuition', label: '直觉' },
  ];

  const handleBasisToggle = (basisId: string) => {
    setBasisUsed((prev) =>
      prev.includes(basisId)
        ? prev.filter((id) => id !== basisId)
        : [...prev, basisId]
    );
  };

  const handleSubmit = () => {
    if (!satisfaction || basisUsed.length === 0 || !weakness) {
      alert('请完成所有必填项');
      return;
    }

    const finalBasis = otherBasis.trim()
      ? [...basisUsed, `其他: ${otherBasis}`]
      : basisUsed;

    onComplete({
      satisfaction,
      basisUsed: finalBasis,
      weaknessPerceived: weakness,
      improvementThoughts: improvement.trim() || undefined,
    });

    // Reset
    setSatisfaction('');
    setBasisUsed([]);
    setWeakness('');
    setImprovement('');
    setOtherBasis('');
  };

  return (
    <Dialog open={open} onOpenChange={() => {}}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>第 {round} 轮思考后自评</DialogTitle>
          <DialogDescription>
            请花1分钟简短回顾您刚才的思考过程
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Question 1: Satisfaction */}
          <div>
            <Label className="text-base font-medium mb-3 block">
              1. 您对这个回答的满意程度？ *
            </Label>
            <RadioGroup value={satisfaction} onValueChange={setSatisfaction}>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="非常满意" id="sat-very" />
                <Label htmlFor="sat-very" className="font-normal cursor-pointer">
                  非常满意
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="基本满意" id="sat-ok" />
                <Label htmlFor="sat-ok" className="font-normal cursor-pointer">
                  基本满意
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="不确定" id="sat-unsure" />
                <Label htmlFor="sat-unsure" className="font-normal cursor-pointer">
                  不确定
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="不满意" id="sat-no" />
                <Label htmlFor="sat-no" className="font-normal cursor-pointer">
                  不满意
                </Label>
              </div>
            </RadioGroup>
          </div>

          {/* Question 2: Basis */}
          <div>
            <Label className="text-base font-medium mb-3 block">
              2. 您在回答时主要依据什么？（可多选）*
            </Label>
            <div className="space-y-2">
              {basisOptions.map((option) => (
                <div key={option.id} className="flex items-center space-x-2">
                  <Checkbox
                    id={option.id}
                    checked={basisUsed.includes(option.id)}
                    onCheckedChange={() => handleBasisToggle(option.id)}
                  />
                  <Label
                    htmlFor={option.id}
                    className="font-normal cursor-pointer"
                  >
                    {option.label}
                  </Label>
                </div>
              ))}
              <div className="flex items-start gap-2 mt-2">
                <Checkbox
                  id="other-basis"
                  checked={otherBasis.length > 0}
                  onCheckedChange={(checked) => {
                    if (!checked) setOtherBasis('');
                  }}
                />
                <div className="flex-1">
                  <Label htmlFor="other-basis" className="font-normal cursor-pointer">
                    其他：
                  </Label>
                  <input
                    type="text"
                    value={otherBasis}
                    onChange={(e) => setOtherBasis(e.target.value)}
                    className="w-full mt-1 px-3 py-1 border border-gray-300 rounded text-sm"
                    placeholder="请说明..."
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Question 3: Weakness */}
          <div>
            <Label className="text-base font-medium mb-3 block">
              3. 您觉得这个回答最薄弱的地方是？ *
            </Label>
            <RadioGroup value={weakness} onValueChange={setWeakness}>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="证据不足" id="weak-evidence" />
                <Label htmlFor="weak-evidence" className="font-normal cursor-pointer">
                  证据不足
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="逻辑不严密" id="weak-logic" />
                <Label htmlFor="weak-logic" className="font-normal cursor-pointer">
                  逻辑不严密
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="考虑不全面" id="weak-incomplete" />
                <Label htmlFor="weak-incomplete" className="font-normal cursor-pointer">
                  考虑不全面
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="没有明显问题" id="weak-none" />
                <Label htmlFor="weak-none" className="font-normal cursor-pointer">
                  没有明显问题
                </Label>
              </div>
            </RadioGroup>
          </div>

          {/* Question 4: Improvement (optional) */}
          <div>
            <Label htmlFor="improvement" className="text-base font-medium mb-2 block">
              4. 如果再有时间，您会如何改进这个回答？（选填）
            </Label>
            <Textarea
              id="improvement"
              value={improvement}
              onChange={(e) => setImprovement(e.target.value)}
              placeholder="例如：我会收集更多证据、考虑反面观点..."
              className="min-h-[100px]"
            />
          </div>
        </div>

        <div className="flex justify-end gap-3 pt-4 border-t">
          <Button
            onClick={handleSubmit}
            disabled={!satisfaction || basisUsed.length === 0 || !weakness}
          >
            完成自评
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
