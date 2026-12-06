# @beggar-bot/x402-client

Source: [https://github.com/beggar-bot-x402/beggar-bot-connectors/tree/main/packages/x402-client](https://github.com/beggar-bot-x402/beggar-bot-connectors/tree/main/packages/x402-client)

Core client for Beggar Bot's pay-per-call APIs. A request that returns HTTP 402 is signed with the **buyer's** wallet (EIP-3009 `transferWithAuthorization` for USDC on Base) and retried with `PAYMENT-SIGNATURE` (x402 v2) or `X-PAYMENT` (v1).

Default price is $0.02 USDC per call. The client will refuse to sign if the 402 asks for more than the configured cap (default $0.02).

```js
import { paidGet, privateKeySigner } from "@beggar-bot/x402-client";

const signer = privateKeySigner(process.env.BUYER_PRIVATE_KEY);
const { data, payment } = await paidGet("/v1/wallet-portfolio", { address: "0x…" }, { signer });
```

`payment.transaction` is the settlement hash when the server returns a `PAYMENT-RESPONSE` header.

A viem account can be used directly if it has `address` and `signTypedData`.
