import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from './ui/dialog';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { RadioGroup, RadioGroupItem } from './ui/radio-group';

export interface UserProfile {
  demographic: {
    ageRange: string;
    education: string;
    major: string;
    thinkingTraining: string;
  };
  deviceInfo: {
    device: string;
    browser: string;
    screenSize: string;
  };
}

interface UserProfileDialogProps {
  open: boolean;
  onComplete: (profile: UserProfile) => void;
}

export default function UserProfileDialog({ open, onComplete }: UserProfileDialogProps) {
  const [ageRange, setAgeRange] = useState('');
  const [education, setEducation] = useState('');
  const [major, setMajor] = useState('');
  const [thinkingTraining, setThinkingTraining] = useState('');

  const handleSubmit = () => {
    if (!ageRange || !education || !thinkingTraining) {
      alert('请填写所有必填项');
      return;
    }

    const profile: UserProfile = {
      demographic: {
        ageRange,
        education,
        major,
        thinkingTraining,
      },
      deviceInfo: {
        device: /mobile|android|iphone|ipad/i.test(navigator.userAgent) ? 'mobile' : 'desktop',
        browser: navigator.userAgent.includes('Chrome') ? 'Chrome' 
          : navigator.userAgent.includes('Safari') ? 'Safari'
          : navigator.userAgent.includes('Firefox') ? 'Firefox'
          : 'Other',
        screenSize: `${window.screen.width}x${window.screen.height}`,
      },
    };

    onComplete(profile);
  };

  return (
    <Dialog open={open} onOpenChange={() => {}}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>开始前的简短问卷</DialogTitle>
          <DialogDescription>
            为了更好地分析您的思维过程，请提供以下信息（用于研究目的，不会用于其他用途）
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          <div>
            <Label htmlFor="ageRange" className="text-base font-medium mb-2 block">
              年龄段 *
            </Label>
            <Select value={ageRange} onValueChange={setAgeRange}>
              <SelectTrigger id="ageRange">
                <SelectValue placeholder="请选择年龄段" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="18-24">18-24岁</SelectItem>
                <SelectItem value="25-34">25-34岁</SelectItem>
                <SelectItem value="35-44">35-44岁</SelectItem>
                <SelectItem value="45-54">45-54岁</SelectItem>
                <SelectItem value="55+">55岁以上</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label htmlFor="education" className="text-base font-medium mb-2 block">
              教育程度 *
            </Label>
            <Select value={education} onValueChange={setEducation}>
              <SelectTrigger id="education">
                <SelectValue placeholder="请选择教育程度" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="高中及以下">高中及以下</SelectItem>
                <SelectItem value="专科">专科</SelectItem>
                <SelectItem value="本科">本科</SelectItem>
                <SelectItem value="硕士">硕士</SelectItem>
                <SelectItem value="博士">博士</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label htmlFor="major" className="text-base font-medium mb-2 block">
              专业领域（选填）
            </Label>
            <Input
              id="major"
              value={major}
              onChange={(e) => setMajor(e.target.value)}
              placeholder="例如：计算机科学、心理学、经济学等"
            />
          </div>

          <div>
            <Label className="text-base font-medium mb-3 block">
              是否接受过审辩性思维/批判性思维训练？ *
            </Label>
            <RadioGroup value={thinkingTraining} onValueChange={setThinkingTraining}>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="有" id="training-yes" />
                <Label htmlFor="training-yes" className="font-normal cursor-pointer">
                  有，接受过系统训练
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="有一些了解" id="training-some" />
                <Label htmlFor="training-some" className="font-normal cursor-pointer">
                  有一些了解，但未系统学习
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="无" id="training-no" />
                <Label htmlFor="training-no" className="font-normal cursor-pointer">
                  无，没有相关训练
                </Label>
              </div>
            </RadioGroup>
          </div>
        </div>

        <div className="flex justify-end gap-3 pt-4 border-t">
          <Button
            onClick={handleSubmit}
            disabled={!ageRange || !education || !thinkingTraining}
            className="min-w-[120px]"
          >
            开始评估
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
