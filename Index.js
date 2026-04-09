import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import axios from "axios";
import fs from "fs";
import path from "path";
const envPath = path.join(process.cwd(), ".env");
const raw = fs.existsSync(envPath) ? fs.readFileSync(envPath, "utf-8") : "";
raw.split("\n").forEach(l => { const i = l.indexOf("="); if(i>0) process.env[l.slice(0,i).trim()] = l.slice(i+1).trim(); });
const BASE_URL = process.env.N8N_BASE_URL;
const API_KEY = process.env.N8N_API_KEY;
function getClient() { return axios.create({ baseURL: `${BASE_URL}/api/v1`, timeout: 15000, headers: { "X-N8N-API-KEY": API_KEY } }); }
function errMsg(e) { if(axios.isAxiosError(e)) { return `Error ${e.response?.status}: ${e.response?.data?.message ?? e.message}`; } return String(e); }
const server = new McpServer({ name: "n8n-mcp-server", version: "1.0.0" });
server.registerTool("n8n_list_workflows", { title: "Listar Workflows", description: "Lista workflows de n8n", inputSchema: z.object({}) }, async () => { try { const r = await getClient().get("/workflows"); const t = r.data.data.map(w => `[${w.id}] ${w.name} (${w.active?"activo":"inactivo"})`).join("\n"); return { content: [{ type: "text", text: t||"Sin workflows" }] }; } catch(e) { return { content: [{ type: "text", text: errMsg(e) }] }; } });
server.registerTool("n8n_get_workflow", { title: "Ver Workflow", description: "Ver workflow por ID", inputSchema: z.object({ id: z.string() }) }, async ({ id }) => { try { const r = await getClient().get(`/workflows/${id}`); return { content: [{ type: "text", text: JSON.stringify(r.data,null,2) }] }; } catch(e) { return { content: [{ type: "text", text: errMsg(e) }] }; } });
server.registerTool("n8n_activate_workflow", { title: "Activar Workflow", description: "Activa un workflow", inputSchema: z.object({ id: z.string() }) }, async ({ id }) => { try { const r = await getClient().post(`/workflows/${id}/activate`); return { content: [{ type: "text", text: `Activado: ${r.data.name}` }] }; } catch(e) { return { content: [{ type: "text", text: errMsg(e) }] }; } });
server.registerTool("n8n_deactivate_workflow", { title: "Desactivar Workflow", description: "Desactiva un workflow", inputSchema: z.object({ id: z.string() }) }, async ({ id }) => { try { const r = await getClient().post(`/workflows/${id}/deactivate`); return { content: [{ type: "text", text: `Desactivado: ${r.data.name}` }] }; } catch(e) { return { content: [{ type: "text", text: errMsg(e) }] }; } });
server.registerTool("n8n_list_executions", { title: "Listar Ejecuciones", description: "Lista ejecuciones recientes", inputSchema: z.object({ workflowId: z.string().optional() }) }, async ({ workflowId }) => { try { const r = await getClient().get("/executions", { params: workflowId?{workflowId}:{} }); const t = r.data.data.map(e => `[${e.id}] ${e.workflowId} ${e.status}`).join("\n"); return { content: [{ type: "text", text: t||"Sin ejecuciones" }] }; } catch(e) { return { content: [{ type: "text", text: errMsg(e) }] }; } });
server.registerTool("n8n_list_tags", { title: "Listar Tags", description: "Lista todos los tags", inputSchema: z.object({}) }, async () => { try { const r = await getClient().get("/tags"); const t = r.data.data.map(t => `[${t.id}] ${t.name}`).join("\n"); return { content: [{ type: "text", text: t||"Sin tags" }] }; } catch(e) { return { content: [{ type: "text", text: errMsg(e) }] }; } });
const transport = new StdioServerTransport();
await server.connect(transport);
console.error("n8n MCP Server listo");
