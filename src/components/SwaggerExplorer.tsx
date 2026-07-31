import React, { useState } from 'react';
import { Terminal, Send, CheckCircle, AlertCircle, Copy, Code, Layers } from 'lucide-react';

export const SwaggerExplorer: React.FC = () => {
  const [selectedEndpoint, setSelectedEndpoint] = useState<string>('/api/v1/issues');
  const [method, setMethod] = useState<'GET' | 'POST' | 'PATCH'>('GET');
  const [requestBody, setRequestBody] = useState<string>(
    JSON.stringify(
      {
        summary: 'Implement Stripe Webhook Signature Verification',
        description: 'Verify HMAC SHA-256 header signature for charge.succeeded events',
        type: 'STORY',
        priority: 'HIGH',
        storyPoints: 5,
        projectId: 'proj-1'
      },
      null,
      2
    )
  );

  const [responseStatus, setResponseStatus] = useState<number | null>(null);
  const [responseHeaders, setResponseHeaders] = useState<Record<string, string>>({});
  const [responseBody, setResponseBody] = useState<string>('');
  const [loading, setLoading] = useState(false);

  const handleExecuteRequest = async () => {
    setLoading(true);
    setResponseStatus(null);
    setResponseBody('');

    try {
      const options: RequestInit = {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer demo-jwt-access-token-alex-rivers'
        }
      };

      if (method === 'POST' || method === 'PATCH') {
        options.body = requestBody;
      }

      const res = await fetch(selectedEndpoint, options);
      setResponseStatus(res.status);

      const headersObj: Record<string, string> = {};
      res.headers.forEach((val, key) => {
        headersObj[key] = val;
      });
      setResponseHeaders(headersObj);

      const data = await res.json();
      setResponseBody(JSON.stringify(data, null, 2));
    } catch (err: any) {
      setResponseStatus(500);
      setResponseBody(JSON.stringify({ error: err.message || 'Network error' }, null, 2));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div id="swagger-explorer-view" className="p-4 sm:p-6 flex-1 flex flex-col h-full overflow-y-auto bg-slate-900 text-slate-100 font-sans">
      <div className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <div className="flex items-center gap-2 text-amber-400 font-mono text-xs font-bold uppercase tracking-wider mb-1">
            <Terminal className="w-4 h-4" />
            <span>OpenAPI 3.0 / Swagger Interactive Explorer</span>
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Express REST API Tester</h1>
          <p className="text-xs text-slate-400">Execute live REST HTTP calls against Node.js Express backend routes.</p>
        </div>

        <a
          href="/api/v1/openapi.json"
          target="_blank"
          rel="noreferrer"
          className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-amber-300 font-mono text-xs rounded border border-slate-700 transition flex items-center gap-1.5 self-start md:self-auto"
        >
          <Code className="w-3.5 h-3.5" />
          <span>View openapi.json</span>
        </a>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 flex-1">
        {/* Endpoint Selector & Request Builder */}
        <div className="lg:col-span-6 space-y-4 bg-slate-950 p-5 rounded-lg border border-slate-800">
          <div className="text-xs font-bold text-slate-400 uppercase tracking-wider">Configure HTTP Request</div>

          {/* Endpoint Route Select */}
          <div className="flex gap-2">
            <select
              value={method}
              onChange={(e) => setMethod(e.target.value as any)}
              className="bg-slate-800 text-amber-300 font-mono font-bold text-xs p-2.5 rounded border border-slate-700 focus:outline-none"
            >
              <option value="GET">GET</option>
              <option value="POST">POST</option>
              <option value="PATCH">PATCH</option>
            </select>

            <select
              value={selectedEndpoint}
              onChange={(e) => setSelectedEndpoint(e.target.value)}
              className="flex-1 bg-slate-800 text-white font-mono text-xs p-2.5 rounded border border-slate-700 focus:outline-none"
            >
              <option value="/api/v1/issues">GET /api/v1/issues (List & Filter)</option>
              <option value="/api/v1/issues?type=BUG">GET /api/v1/issues?type=BUG</option>
              <option value="/api/v1/issues">POST /api/v1/issues (Create Issue)</option>
              <option value="/api/v1/issues/issue-101/status">PATCH /api/v1/issues/issue-101/status</option>
              <option value="/api/v1/projects">GET /api/v1/projects</option>
              <option value="/api/v1/sprints">GET /api/v1/sprints</option>
              <option value="/api/v1/epics">GET /api/v1/epics</option>
              <option value="/api/v1/users">GET /api/v1/users</option>
              <option value="/api/v1/analytics/stats">GET /api/v1/analytics/stats</option>
              <option value="/api/health">GET /api/health</option>
            </select>
          </div>

          {/* JSON Body editor for POST/PATCH */}
          {(method === 'POST' || method === 'PATCH') && (
            <div>
              <label className="text-xs font-mono font-semibold text-slate-400 block mb-1">
                JSON Request Payload
              </label>
              <textarea
                rows={8}
                value={requestBody}
                onChange={(e) => setRequestBody(e.target.value)}
                className="w-full bg-slate-900 text-emerald-400 font-mono text-xs p-3 rounded border border-slate-800 focus:outline-none focus:border-amber-500"
              />
            </div>
          )}

          {/* Header Preview */}
          <div className="p-3 bg-slate-900 rounded border border-slate-800 text-xs font-mono text-slate-400 space-y-1">
            <div><span className="text-amber-400">Authorization:</span> Bearer jwt-access-token-alex-rivers</div>
            <div><span className="text-amber-400">Content-Type:</span> application/json</div>
          </div>

          <button
            onClick={handleExecuteRequest}
            disabled={loading}
            className="w-full py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs uppercase tracking-wider rounded shadow-md transition flex items-center justify-center gap-2"
          >
            <Send className="w-4 h-4" />
            <span>{loading ? 'Executing HTTP Request...' : 'Send REST Request'}</span>
          </button>
        </div>

        {/* Response Inspector */}
        <div className="lg:col-span-6 bg-slate-950 p-5 rounded-lg border border-slate-800 flex flex-col">
          <div className="flex items-center justify-between mb-3 border-b border-slate-800 pb-2">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">HTTP Response Payload</span>
            {responseStatus && (
              <span
                className={`font-mono text-xs font-bold px-2 py-0.5 rounded ${
                  responseStatus >= 200 && responseStatus < 300
                    ? 'bg-emerald-950 text-emerald-400 border border-emerald-800'
                    : 'bg-red-950 text-red-400 border border-red-800'
                }`}
              >
                Status {responseStatus}
              </span>
            )}
          </div>

          <div className="flex-1 bg-slate-900 rounded border border-slate-800 p-4 font-mono text-xs overflow-x-auto text-emerald-300">
            {responseBody ? (
              <pre>{responseBody}</pre>
            ) : (
              <div className="text-slate-600 italic">Click "Send REST Request" to inspect live response output.</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
