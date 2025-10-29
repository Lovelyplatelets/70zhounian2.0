"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.initCloud = initCloud;
exports.getDb = getDb;
const node_sdk_1 = __importDefault(require("@cloudbase/node-sdk"));
let app = null;
function initCloud() {
    if (!app) {
        app = node_sdk_1.default.init({
            env: process.env.TCB_ENV || process.env.SCF_NAMESPACE,
        });
    }
    return app;
}
function getDb() {
    return initCloud().database();
}
