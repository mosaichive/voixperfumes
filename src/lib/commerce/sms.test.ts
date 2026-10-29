import { afterEach, describe, expect, it, vi } from "vitest";
vi.mock("../products/store.server", () => ({ productDatabase: vi.fn() }));
import { productDatabase } from "../products/store.server";
import { notifyOrderSms, orderSms, sendSms, smsConfig, smsPhone } from "./sms.server";
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); vi.clearAllMocks(); });
function configure() { vi.stubEnv("AFRICASTALKING_API_KEY", "test-key"); vi.stubEnv("AFRICASTALKING_MODE", "sandbox"); }
describe("Africa's Talking order SMS", () => {
 it("defaults to sandbox and requires explicit live activation and sender", () => {
  configure(); expect(smsConfig()?.username).toBe("sandbox");
  vi.stubEnv("AFRICASTALKING_MODE", "live"); vi.stubEnv("AFRICASTALKING_USERNAME", "voix");
  expect(smsConfig()).toBeNull();
  vi.stubEnv("AFRICASTALKING_LIVE_ENABLED", "true"); vi.stubEnv("AFRICASTALKING_SENDER_ID", "VOIX");
  expect(smsConfig()?.endpoint).toBe("https://api.africastalking.com/version1/messaging");
 });
 it("normalizes Ghana and international numbers without guessing other countries", () => {
  expect(smsPhone("054 490 9011", "Ghana")).toBe("+233544909011");
  expect(smsPhone("0044 7700 900123", "United Kingdom")).toBe("+447700900123");
  expect(() => smsPhone("0544909011", "United States")).toThrow();
  expect(() => smsPhone("+2331,+2332", "Ghana")).toThrow();
 });
 it("does not equate order requests with payment and distinguishes pickup", () => {
  const order={reference:"VX123",status:"Shipped",mode:"pickup"};
  expect(orderSms(order,"created")).toContain("not a payment confirmation");
  expect(orderSms(order,"status")).toContain("ready for collection");
  expect(orderSms({...order,mode:"ship"},"status")).toContain("dispatched");
  expect(orderSms({...order,status:"Pending"},"status")).toBeNull();
 });
 it("sends to sandbox and requires per-recipient provider acceptance", async () => {
  configure(); const fetchMock=vi.fn().mockResolvedValue({ok:true,json:async()=>({SMSMessageData:{Recipients:[{statusCode:101,messageId:"id1"}]}})}); vi.stubGlobal("fetch",fetchMock);
  await expect(sendSms("+233544909011","Test")).resolves.toBe("id1");
  expect(fetchMock.mock.calls[0]?.[0]).toContain("api.sandbox.africastalking.com");
  fetchMock.mockResolvedValue({ok:true,json:async()=>({SMSMessageData:{Recipients:[{statusCode:406}]}})});
  await expect(sendSms("+233544909011","Test")).rejects.toThrow();
 });
 it("does not send duplicate order events", async () => {
  configure(); const fetchMock=vi.fn(); vi.stubGlobal("fetch",fetchMock);
  const single=vi.fn().mockResolvedValue({data:{id:"order1",reference:"VX123",version:1,status:"Pending",mode:"ship",address:{phone:"0544909011",country:"Ghana"}}});
  vi.mocked(productDatabase).mockReturnValue({from:(table:string)=>table==="store_orders"?{select:()=>({eq:()=>({single})})}:{insert:async()=>({error:{code:"23505"}})}} as any);
  expect(await notifyOrderSms("VX123","created")).toContain("already attempted");
  expect(fetchMock).not.toHaveBeenCalled();
 });
 it("does not contact the provider when unconfigured",async()=>{
  vi.stubEnv("AFRICASTALKING_API_KEY",""); const fetchMock=vi.fn();vi.stubGlobal("fetch",fetchMock);
  expect(await notifyOrderSms("VX123","created")).toContain("not configured");expect(fetchMock).not.toHaveBeenCalled();
 });
});
