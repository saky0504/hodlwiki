'use client';

import { useState } from 'react';
import { mirrorCollection } from '@/app/actions/indexer';
// Next.js 14에서는 경로 별칭(@/)이 자동으로 설정됩니다.
// 만약 경로 오류가 발생하면 tsconfig.json에 paths 설정을 추가하세요.
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Loader2, CheckCircle2, XCircle, Info } from 'lucide-react';

export default function MirrorPage() {
  const [contractAddress, setContractAddress] = useState('');
  const [startId, setStartId] = useState('');
  const [endId, setEndId] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{
    success: boolean;
    processed: number;
    saved: number;
    errors: string[];
  } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Validate inputs
    if (!contractAddress || !contractAddress.startsWith('0x') || contractAddress.length !== 42) {
      alert('Invalid contract address. Must be a 42-character hex string starting with 0x.');
      return;
    }

    const start = parseInt(startId, 10);
    const end = parseInt(endId, 10);

    if (isNaN(start) || isNaN(end) || start < 0 || end < start) {
      alert('Invalid token ID range. Start ID must be less than or equal to End ID.');
      return;
    }

    setLoading(true);
    setResult(null);

    try {
      const mirrorResult = await mirrorCollection(
        contractAddress,
        start,
        end
      );
      setResult(mirrorResult);
    } catch (error) {
      setResult({
        success: false,
        processed: 0,
        saved: 0,
        errors: [error instanceof Error ? error.message : String(error)],
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container mx-auto py-8 px-4 max-w-2xl">
      <Card>
        <CardHeader>
          <CardTitle>NFT Mirror Tool</CardTitle>
          <CardDescription>
            Mirror NFT metadata from Kaia blockchain to Supabase database
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="contract-address">Contract Address</Label>
              <Input
                id="contract-address"
                type="text"
                placeholder="0x..."
                value={contractAddress}
                onChange={(e) => setContractAddress(e.target.value)}
                disabled={loading}
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="start-id">Start Token ID</Label>
                <Input
                  id="start-id"
                  type="number"
                  placeholder="0"
                  value={startId}
                  onChange={(e) => setStartId(e.target.value)}
                  disabled={loading}
                  required
                  min="0"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="end-id">End Token ID</Label>
                <Input
                  id="end-id"
                  type="number"
                  placeholder="100"
                  value={endId}
                  onChange={(e) => setEndId(e.target.value)}
                  disabled={loading}
                  required
                  min="0"
                />
              </div>
            </div>

            <Button type="submit" disabled={loading} className="w-full">
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Mirroring...
                </>
              ) : (
                'Start Mirroring'
              )}
            </Button>
          </form>

          {result && (
            <div className="mt-6 space-y-4">
              <Alert
                variant={result.success ? 'default' : 'destructive'}
                className={
                  result.success
                    ? 'border-green-500 bg-green-50 dark:bg-green-950'
                    : ''
                }
              >
                <div className="flex items-start gap-2">
                  {result.success ? (
                    <CheckCircle2 className="h-5 w-5 text-green-600 mt-0.5" />
                  ) : (
                    <XCircle className="h-5 w-5 text-red-600 mt-0.5" />
                  )}
                  <div className="flex-1">
                    <AlertDescription>
                      {result.success
                        ? `Successfully mirrored ${result.saved} out of ${result.processed} NFTs`
                        : `Failed to mirror NFTs. ${result.saved} out of ${result.processed} saved.`}
                    </AlertDescription>
                  </div>
                </div>
              </Alert>

              {result.errors.length > 0 && (
                <Alert variant="destructive">
                  <Info className="h-5 w-5 mt-0.5" />
                  <AlertDescription>
                    <div className="font-semibold mb-2">Errors ({result.errors.length}):</div>
                    <ul className="list-disc list-inside space-y-1 text-sm max-h-32 overflow-y-auto">
                      {result.errors.map((error, index) => (
                        <li key={index}>{error}</li>
                      ))}
                    </ul>
                  </AlertDescription>
                </Alert>
              )}

              {result.success && (
                <Alert>
                  <Info className="h-5 w-5 mt-0.5" />
                  <AlertDescription>
                    <div className="font-semibold mb-1">Statistics:</div>
                    <div className="text-sm space-y-1">
                      <div>Processed: {result.processed} NFTs</div>
                      <div>Saved: {result.saved} NFTs</div>
                      <div>Failed: {result.processed - result.saved} NFTs</div>
                    </div>
                  </AlertDescription>
                </Alert>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

