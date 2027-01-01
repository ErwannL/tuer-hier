import { createRequire as __cr } from 'node:module'; const require = __cr(import.meta.url);
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __require = /* @__PURE__ */ ((x) => typeof require !== "undefined" ? require : typeof Proxy !== "undefined" ? new Proxy(x, {
  get: (a, b) => (typeof require !== "undefined" ? require : a)[b]
}) : x)(function(x) {
  if (typeof require !== "undefined") return require.apply(this, arguments);
  throw Error('Dynamic require of "' + x + '" is not supported');
});
var __esm = (fn, res, err) => function __init() {
  if (err) throw err[0];
  try {
    return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
  } catch (e) {
    throw err = [e], e;
  }
};
var __commonJS = (cb, mod) => function __require2() {
  try {
    return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
  } catch (e) {
    throw mod = 0, e;
  }
};
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// node_modules/ws/lib/constants.js
var require_constants = __commonJS({
  "node_modules/ws/lib/constants.js"(exports, module) {
    "use strict";
    var BINARY_TYPES = ["nodebuffer", "arraybuffer", "fragments"];
    var hasBlob = typeof Blob !== "undefined";
    if (hasBlob) BINARY_TYPES.push("blob");
    module.exports = {
      BINARY_TYPES,
      CLOSE_TIMEOUT: 3e4,
      EMPTY_BUFFER: Buffer.alloc(0),
      GUID: "258EAFA5-E914-47DA-95CA-C5AB0DC85B11",
      hasBlob,
      kForOnEventAttribute: /* @__PURE__ */ Symbol("kIsForOnEventAttribute"),
      kListener: /* @__PURE__ */ Symbol("kListener"),
      kStatusCode: /* @__PURE__ */ Symbol("status-code"),
      kWebSocket: /* @__PURE__ */ Symbol("websocket"),
      NOOP: () => {
      }
    };
  }
});

// node_modules/ws/lib/buffer-util.js
var require_buffer_util = __commonJS({
  "node_modules/ws/lib/buffer-util.js"(exports, module) {
    "use strict";
    var { websocketMask, websocketUnmask } = __require("http");
    var {
      types: { isAnyArrayBuffer }
    } = __require("util");
    var { EMPTY_BUFFER } = require_constants();
    var FastBuffer = Buffer[Symbol.species];
    function concat(list2, totalLength) {
      if (list2.length === 0) return EMPTY_BUFFER;
      if (list2.length === 1) return list2[0];
      const target = Buffer.allocUnsafe(totalLength);
      let offset = 0;
      for (let i = 0; i < list2.length; i++) {
        const buf2 = list2[i];
        target.set(buf2, offset);
        offset += buf2.length;
      }
      if (offset < totalLength) {
        return new FastBuffer(target.buffer, target.byteOffset, offset);
      }
      return target;
    }
    function concatSlow(list2, totalLength) {
      if (list2.length === 0) return EMPTY_BUFFER;
      if (list2.length === 1) {
        const buf2 = list2[0];
        if (buf2.length === buf2.buffer.byteLength) return buf2;
        const target2 = Buffer.allocUnsafeSlow(buf2.length);
        target2.set(buf2);
        return target2;
      }
      const target = Buffer.allocUnsafeSlow(totalLength);
      let offset = 0;
      for (let i = 0; i < list2.length; i++) {
        const buf2 = list2[i];
        target.set(buf2, offset);
        offset += buf2.length;
      }
      if (offset < totalLength) {
        return new FastBuffer(target.buffer, target.byteOffset, offset);
      }
      return target;
    }
    function _mask(source, mask, output, offset, length) {
      for (let i = 0; i < length; i++) {
        output[offset + i] = source[i] ^ mask[i & 3];
      }
    }
    function _unmask(buffer, mask) {
      for (let i = 0; i < buffer.length; i++) {
        buffer[i] ^= mask[i & 3];
      }
    }
    function toArrayBuffer(buf2) {
      if (buf2.length === buf2.buffer.byteLength) {
        return buf2.buffer;
      }
      return buf2.buffer.slice(buf2.byteOffset, buf2.byteOffset + buf2.length);
    }
    function toBuffer(data) {
      toBuffer.readOnly = true;
      if (Buffer.isBuffer(data)) return data;
      let buf2;
      if (isAnyArrayBuffer(data)) {
        buf2 = new FastBuffer(data);
      } else if (ArrayBuffer.isView(data)) {
        buf2 = new FastBuffer(data.buffer, data.byteOffset, data.byteLength);
      } else {
        buf2 = Buffer.from(data);
        toBuffer.readOnly = false;
      }
      return buf2;
    }
    module.exports = {
      concat,
      concatSlow,
      mask: _mask,
      toArrayBuffer,
      toBuffer,
      unmask: _unmask
    };
    if (websocketMask) {
      module.exports.mask = function(source, mask, output, offset, length) {
        if (length < 24) _mask(source, mask, output, offset, length);
        else websocketMask(source, mask, output, offset, length);
      };
      module.exports.unmask = function(buffer, mask) {
        if (buffer.length < 24) _unmask(buffer, mask);
        else websocketUnmask(buffer, mask);
      };
    } else if (!process.env.WS_NO_BUFFER_UTIL) {
      try {
        const bufferUtil = __require("bufferutil");
        module.exports.mask = function(source, mask, output, offset, length) {
          if (length < 48) _mask(source, mask, output, offset, length);
          else bufferUtil.mask(source, mask, output, offset, length);
        };
        module.exports.unmask = function(buffer, mask) {
          if (buffer.length < 32) _unmask(buffer, mask);
          else bufferUtil.unmask(buffer, mask);
        };
      } catch (e) {
      }
    }
  }
});

// node_modules/ws/lib/limiter.js
var require_limiter = __commonJS({
  "node_modules/ws/lib/limiter.js"(exports, module) {
    "use strict";
    var kDone = /* @__PURE__ */ Symbol("kDone");
    var kRun = /* @__PURE__ */ Symbol("kRun");
    var Limiter = class {
      /**
       * Creates a new `Limiter`.
       *
       * @param {Number} [concurrency=Infinity] The maximum number of jobs allowed
       *     to run concurrently
       */
      constructor(concurrency) {
        this[kDone] = () => {
          this.pending--;
          this[kRun]();
        };
        this.concurrency = concurrency || Infinity;
        this.jobs = [];
        this.pending = 0;
      }
      /**
       * Adds a job to the queue.
       *
       * @param {Function} job The job to run
       * @public
       */
      add(job) {
        this.jobs.push(job);
        this[kRun]();
      }
      /**
       * Removes a job from the queue and runs it if possible.
       *
       * @private
       */
      [kRun]() {
        if (this.pending === this.concurrency) return;
        if (this.jobs.length) {
          const job = this.jobs.shift();
          this.pending++;
          job(this[kDone]);
        }
      }
    };
    module.exports = Limiter;
  }
});

// node_modules/ws/lib/permessage-deflate.js
var require_permessage_deflate = __commonJS({
  "node_modules/ws/lib/permessage-deflate.js"(exports, module) {
    "use strict";
    var zlib = __require("zlib");
    var bufferUtil = require_buffer_util();
    var Limiter = require_limiter();
    var { kStatusCode, NOOP } = require_constants();
    var FastBuffer = Buffer[Symbol.species];
    var TRAILER = Buffer.from([0, 0, 255, 255]);
    var kPerMessageDeflate = /* @__PURE__ */ Symbol("permessage-deflate");
    var kTotalLength = /* @__PURE__ */ Symbol("total-length");
    var kCallback = /* @__PURE__ */ Symbol("callback");
    var kBuffers = /* @__PURE__ */ Symbol("buffers");
    var windowBitsRegex = /^(?:[89]|1[0-5])$/;
    var zlibLimiter;
    var PerMessageDeflate2 = class {
      /**
       * Creates a PerMessageDeflate instance.
       *
       * @param {Object} [options] Configuration options
       * @param {(Boolean|Number)} [options.clientMaxWindowBits] Advertise support
       *     for, or request, a custom client window size
       * @param {Boolean} [options.clientNoContextTakeover=false] Advertise/
       *     acknowledge disabling of client context takeover
       * @param {Number} [options.concurrencyLimit=10] The number of concurrent
       *     calls to zlib
       * @param {Boolean} [options.isServer=false] Create the instance in either
       *     server or client mode
       * @param {Number} [options.maxPayload=0] The maximum allowed message length
       * @param {(Boolean|Number)} [options.serverMaxWindowBits] Request/confirm the
       *     use of a custom server window size
       * @param {Boolean} [options.serverNoContextTakeover=false] Request/accept
       *     disabling of server context takeover
       * @param {Number} [options.threshold=1024] Size (in bytes) below which
       *     messages should not be compressed if context takeover is disabled
       * @param {Object} [options.zlibDeflateOptions] Options to pass to zlib on
       *     deflate
       * @param {Object} [options.zlibInflateOptions] Options to pass to zlib on
       *     inflate
       */
      constructor(options) {
        this._options = options || {};
        this._threshold = this._options.threshold !== void 0 ? this._options.threshold : 1024;
        this._maxPayload = this._options.maxPayload | 0;
        this._isServer = !!this._options.isServer;
        this._deflate = null;
        this._inflate = null;
        this.params = null;
        if (!zlibLimiter) {
          const concurrency = this._options.concurrencyLimit !== void 0 ? this._options.concurrencyLimit : 10;
          zlibLimiter = new Limiter(concurrency);
        }
      }
      /**
       * @type {String}
       */
      static get extensionName() {
        return "permessage-deflate";
      }
      /**
       * Create an extension negotiation offer.
       *
       * @return {Object} Extension parameters
       * @public
       */
      offer() {
        const params = {};
        if (this._options.serverNoContextTakeover) {
          params.server_no_context_takeover = true;
        }
        if (this._options.clientNoContextTakeover) {
          params.client_no_context_takeover = true;
        }
        if (this._options.serverMaxWindowBits) {
          params.server_max_window_bits = this._options.serverMaxWindowBits;
        }
        if (this._options.clientMaxWindowBits) {
          params.client_max_window_bits = this._options.clientMaxWindowBits;
        } else if (this._options.clientMaxWindowBits == null) {
          params.client_max_window_bits = true;
        }
        return params;
      }
      /**
       * Accept an extension negotiation offer/response.
       *
       * @param {Array} configurations The extension negotiation offers/response
       * @return {Object} Accepted configuration
       * @public
       */
      accept(configurations) {
        configurations = this.normalizeParams(configurations);
        this.params = this._isServer ? this.acceptAsServer(configurations) : this.acceptAsClient(configurations);
        return this.params;
      }
      /**
       * Releases all resources used by the extension.
       *
       * @public
       */
      cleanup() {
        if (this._inflate) {
          this._inflate.close();
          this._inflate = null;
        }
        if (this._deflate) {
          const callback = this._deflate[kCallback];
          this._deflate.close();
          this._deflate = null;
          if (callback) {
            callback(
              new Error(
                "The deflate stream was closed while data was being processed"
              )
            );
          }
        }
      }
      /**
       *  Accept an extension negotiation offer.
       *
       * @param {Array} offers The extension negotiation offers
       * @return {Object} Accepted configuration
       * @private
       */
      acceptAsServer(offers) {
        const opts = this._options;
        const accepted = offers.find((params) => {
          if (opts.serverNoContextTakeover === false && params.server_no_context_takeover || params.server_max_window_bits && (opts.serverMaxWindowBits === false || typeof opts.serverMaxWindowBits === "number" && opts.serverMaxWindowBits > params.server_max_window_bits) || typeof opts.clientMaxWindowBits === "number" && (typeof params.client_max_window_bits === "number" ? opts.clientMaxWindowBits > params.client_max_window_bits : !params.client_max_window_bits)) {
            return false;
          }
          return true;
        });
        if (!accepted) {
          throw new Error("None of the extension offers can be accepted");
        }
        if (opts.serverNoContextTakeover) {
          accepted.server_no_context_takeover = true;
        }
        if (opts.clientNoContextTakeover) {
          accepted.client_no_context_takeover = true;
        }
        if (typeof opts.serverMaxWindowBits === "number") {
          accepted.server_max_window_bits = opts.serverMaxWindowBits;
        }
        if (typeof opts.clientMaxWindowBits === "number") {
          accepted.client_max_window_bits = opts.clientMaxWindowBits;
        } else if (accepted.client_max_window_bits === true || opts.clientMaxWindowBits === false) {
          delete accepted.client_max_window_bits;
        }
        return accepted;
      }
      /**
       * Accept the extension negotiation response.
       *
       * @param {Array} response The extension negotiation response
       * @return {Object} Accepted configuration
       * @private
       */
      acceptAsClient(response) {
        if (response.length > 1) {
          throw new Error("Multiple extension negotiation responses");
        }
        const params = response[0];
        if (!params.client_no_context_takeover) {
          if (this._options.clientNoContextTakeover) {
            params.client_no_context_takeover = true;
          }
        } else if (this._options.clientNoContextTakeover === false) {
          throw new Error('Unexpected parameter "client_no_context_takeover"');
        }
        if (this._options.serverNoContextTakeover && !params.server_no_context_takeover) {
          throw new Error('Missing parameter "server_no_context_takeover"');
        }
        if (!params.client_max_window_bits) {
          if (typeof this._options.clientMaxWindowBits === "number") {
            params.client_max_window_bits = this._options.clientMaxWindowBits;
          }
        } else if (this._options.clientMaxWindowBits === false || typeof this._options.clientMaxWindowBits === "number" && params.client_max_window_bits > this._options.clientMaxWindowBits) {
          throw new Error(
            'Unexpected or invalid parameter "client_max_window_bits"'
          );
        }
        if (typeof this._options.serverMaxWindowBits === "number" && (!params.server_max_window_bits || params.server_max_window_bits > this._options.serverMaxWindowBits)) {
          throw new Error('Missing or invalid parameter "server_max_window_bits"');
        }
        return params;
      }
      /**
       * Normalize parameters.
       *
       * @param {Array} configurations The extension negotiation offers/response
       * @return {Array} The offers/response with normalized parameters
       * @private
       */
      normalizeParams(configurations) {
        configurations.forEach((params) => {
          Object.keys(params).forEach((key) => {
            let value = params[key];
            if (value.length > 1) {
              throw new Error(`Parameter "${key}" must have only a single value`);
            }
            value = value[0];
            if (key === "client_max_window_bits") {
              if (value !== true) {
                if (!windowBitsRegex.test(value)) {
                  throw new TypeError(
                    `Invalid value for parameter "${key}": ${value}`
                  );
                }
                value = +value;
              } else if (!this._isServer) {
                throw new TypeError(
                  `Invalid value for parameter "${key}": ${value}`
                );
              }
            } else if (key === "server_max_window_bits") {
              if (!windowBitsRegex.test(value)) {
                throw new TypeError(
                  `Invalid value for parameter "${key}": ${value}`
                );
              }
              value = +value;
            } else if (key === "client_no_context_takeover" || key === "server_no_context_takeover") {
              if (value !== true) {
                throw new TypeError(
                  `Invalid value for parameter "${key}": ${value}`
                );
              }
            } else {
              throw new Error(`Unknown parameter "${key}"`);
            }
            params[key] = value;
          });
        });
        return configurations;
      }
      /**
       * Decompress data. Concurrency limited.
       *
       * @param {Buffer} data Compressed data
       * @param {Boolean} fin Specifies whether or not this is the last fragment
       * @param {Function} callback Callback
       * @public
       */
      decompress(data, fin, callback) {
        zlibLimiter.add((done) => {
          this._decompress(data, fin, (err, result) => {
            done();
            callback(err, result);
          });
        });
      }
      /**
       * Compress data. Concurrency limited.
       *
       * @param {(Buffer|String)} data Data to compress
       * @param {Boolean} fin Specifies whether or not this is the last fragment
       * @param {Function} callback Callback
       * @public
       */
      compress(data, fin, callback) {
        zlibLimiter.add((done) => {
          this._compress(data, fin, (err, result) => {
            done();
            callback(err, result);
          });
        });
      }
      /**
       * Decompress data.
       *
       * @param {Buffer} data Compressed data
       * @param {Boolean} fin Specifies whether or not this is the last fragment
       * @param {Function} callback Callback
       * @private
       */
      _decompress(data, fin, callback) {
        const endpoint = this._isServer ? "client" : "server";
        if (!this._inflate) {
          const key = `${endpoint}_max_window_bits`;
          const windowBits = typeof this.params[key] !== "number" ? zlib.Z_DEFAULT_WINDOWBITS : this.params[key];
          this._inflate = zlib.createInflateRaw({
            ...this._options.zlibInflateOptions,
            windowBits
          });
          this._inflate[kPerMessageDeflate] = this;
          this._inflate[kTotalLength] = 0;
          this._inflate[kBuffers] = [];
          this._inflate.on("error", inflateOnError);
          this._inflate.on("data", inflateOnData);
        }
        this._inflate[kCallback] = callback;
        this._inflate.write(data);
        if (fin) this._inflate.write(TRAILER);
        this._inflate.flush(() => {
          if (!this._inflate) {
            return;
          }
          const concat = fin ? bufferUtil.concat : bufferUtil.concatSlow;
          const data2 = concat(this._inflate[kBuffers], this._inflate[kTotalLength]);
          if (this._inflate._readableState.endEmitted) {
            this._inflate.close();
            this._inflate = null;
          } else {
            this._inflate[kTotalLength] = 0;
            this._inflate[kBuffers] = [];
            if (fin && this.params[`${endpoint}_no_context_takeover`]) {
              this._inflate.reset();
            }
          }
          callback(null, data2);
        });
      }
      /**
       * Compress data.
       *
       * @param {(Buffer|String)} data Data to compress
       * @param {Boolean} fin Specifies whether or not this is the last fragment
       * @param {Function} callback Callback
       * @private
       */
      _compress(data, fin, callback) {
        const endpoint = this._isServer ? "server" : "client";
        if (!this._deflate) {
          const key = `${endpoint}_max_window_bits`;
          const windowBits = typeof this.params[key] !== "number" ? zlib.Z_DEFAULT_WINDOWBITS : this.params[key];
          this._deflate = zlib.createDeflateRaw({
            ...this._options.zlibDeflateOptions,
            windowBits
          });
          this._deflate[kTotalLength] = 0;
          this._deflate[kBuffers] = [];
          this._deflate.on("data", deflateOnData);
        }
        this._deflate[kCallback] = callback;
        this._deflate.write(data);
        this._deflate.flush(zlib.Z_SYNC_FLUSH, () => {
          if (!this._deflate) {
            return;
          }
          let data2 = bufferUtil.concat(
            this._deflate[kBuffers],
            this._deflate[kTotalLength]
          );
          if (fin) {
            data2 = new FastBuffer(data2.buffer, data2.byteOffset, data2.length - 4);
          }
          this._deflate[kCallback] = null;
          this._deflate[kTotalLength] = 0;
          this._deflate[kBuffers] = [];
          if (fin && this.params[`${endpoint}_no_context_takeover`]) {
            this._deflate.reset();
          }
          callback(null, data2);
        });
      }
    };
    module.exports = PerMessageDeflate2;
    function deflateOnData(chunk2) {
      this[kBuffers].push(chunk2);
      this[kTotalLength] += chunk2.length;
    }
    function inflateOnData(chunk2) {
      this[kTotalLength] += chunk2.length;
      if (this[kPerMessageDeflate]._maxPayload < 1 || this[kTotalLength] <= this[kPerMessageDeflate]._maxPayload) {
        this[kBuffers].push(chunk2);
        return;
      }
      this.removeListener("data", inflateOnData);
      this.removeListener("error", inflateOnError);
      this.on("error", NOOP);
      this.close();
      this[kPerMessageDeflate]._inflate = null;
      const err = new RangeError("Max payload size exceeded");
      err.code = "WS_ERR_UNSUPPORTED_MESSAGE_LENGTH";
      err[kStatusCode] = 1009;
      this[kCallback](err);
    }
    function inflateOnError(err) {
      this[kPerMessageDeflate]._inflate = null;
      err[kStatusCode] = 1007;
      this[kCallback](err);
    }
  }
});

// node_modules/ws/lib/validation.js
var require_validation = __commonJS({
  "node_modules/ws/lib/validation.js"(exports, module) {
    "use strict";
    var { isUtf8 } = __require("buffer");
    var { hasBlob } = require_constants();
    var tokenChars = [
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      // 0 - 15
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      // 16 - 31
      0,
      1,
      0,
      1,
      1,
      1,
      1,
      1,
      0,
      0,
      1,
      1,
      0,
      1,
      1,
      0,
      // 32 - 47
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      0,
      0,
      0,
      0,
      0,
      0,
      // 48 - 63
      0,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      // 64 - 79
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      0,
      0,
      0,
      1,
      1,
      // 80 - 95
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      // 96 - 111
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      0,
      1,
      0,
      1,
      0
      // 112 - 127
    ];
    function isValidStatusCode(code) {
      return code >= 1e3 && code <= 1014 && code !== 1004 && code !== 1005 && code !== 1006 || code >= 3e3 && code <= 4999;
    }
    function _isValidUTF8(buf2) {
      const len2 = buf2.length;
      let i = 0;
      while (i < len2) {
        if ((buf2[i] & 128) === 0) {
          i++;
        } else if ((buf2[i] & 224) === 192) {
          if (i + 1 === len2 || (buf2[i + 1] & 192) !== 128 || (buf2[i] & 254) === 192) {
            return false;
          }
          i += 2;
        } else if ((buf2[i] & 240) === 224) {
          if (i + 2 >= len2 || (buf2[i + 1] & 192) !== 128 || (buf2[i + 2] & 192) !== 128 || buf2[i] === 224 && (buf2[i + 1] & 224) === 128 || // Overlong
          buf2[i] === 237 && (buf2[i + 1] & 224) === 160) {
            return false;
          }
          i += 3;
        } else if ((buf2[i] & 248) === 240) {
          if (i + 3 >= len2 || (buf2[i + 1] & 192) !== 128 || (buf2[i + 2] & 192) !== 128 || (buf2[i + 3] & 192) !== 128 || buf2[i] === 240 && (buf2[i + 1] & 240) === 128 || // Overlong
          buf2[i] === 244 && buf2[i + 1] > 143 || buf2[i] > 244) {
            return false;
          }
          i += 4;
        } else {
          return false;
        }
      }
      return true;
    }
    function isBlob(value) {
      return hasBlob && typeof value === "object" && typeof value.arrayBuffer === "function" && typeof value.type === "string" && typeof value.stream === "function" && (value[Symbol.toStringTag] === "Blob" || value[Symbol.toStringTag] === "File");
    }
    module.exports = {
      isBlob,
      isValidStatusCode,
      isValidUTF8: _isValidUTF8,
      tokenChars
    };
    if (isUtf8) {
      module.exports.isValidUTF8 = function(buf2) {
        return buf2.length < 24 ? _isValidUTF8(buf2) : isUtf8(buf2);
      };
    } else if (!process.env.WS_NO_UTF_8_VALIDATE) {
      try {
        const isValidUTF8 = __require("utf-8-validate");
        module.exports.isValidUTF8 = function(buf2) {
          return buf2.length < 32 ? _isValidUTF8(buf2) : isValidUTF8(buf2);
        };
      } catch (e) {
      }
    }
  }
});

// node_modules/ws/lib/receiver.js
var require_receiver = __commonJS({
  "node_modules/ws/lib/receiver.js"(exports, module) {
    "use strict";
    var { Writable } = __require("stream");
    var PerMessageDeflate2 = require_permessage_deflate();
    var {
      BINARY_TYPES,
      EMPTY_BUFFER,
      kStatusCode,
      kWebSocket
    } = require_constants();
    var { concat, toArrayBuffer, unmask } = require_buffer_util();
    var { isValidStatusCode, isValidUTF8 } = require_validation();
    var FastBuffer = Buffer[Symbol.species];
    var GET_INFO = 0;
    var GET_PAYLOAD_LENGTH_16 = 1;
    var GET_PAYLOAD_LENGTH_64 = 2;
    var GET_MASK = 3;
    var GET_DATA = 4;
    var INFLATING = 5;
    var DEFER_EVENT = 6;
    var Receiver2 = class extends Writable {
      /**
       * Creates a Receiver instance.
       *
       * @param {Object} [options] Options object
       * @param {Boolean} [options.allowSynchronousEvents=true] Specifies whether
       *     any of the `'message'`, `'ping'`, and `'pong'` events can be emitted
       *     multiple times in the same tick
       * @param {String} [options.binaryType=nodebuffer] The type for binary data
       * @param {Object} [options.extensions] An object containing the negotiated
       *     extensions
       * @param {Boolean} [options.isServer=false] Specifies whether to operate in
       *     client or server mode
       * @param {Number} [options.maxBufferedChunks=0] The maximum number of
       *     buffered data chunks
       * @param {Number} [options.maxFragments=0] The maximum number of message
       *     fragments
       * @param {Number} [options.maxPayload=0] The maximum allowed message length
       * @param {Boolean} [options.skipUTF8Validation=false] Specifies whether or
       *     not to skip UTF-8 validation for text and close messages
       */
      constructor(options = {}) {
        super();
        this._allowSynchronousEvents = options.allowSynchronousEvents !== void 0 ? options.allowSynchronousEvents : true;
        this._binaryType = options.binaryType || BINARY_TYPES[0];
        this._extensions = options.extensions || {};
        this._isServer = !!options.isServer;
        this._maxBufferedChunks = options.maxBufferedChunks | 0;
        this._maxFragments = options.maxFragments | 0;
        this._maxPayload = options.maxPayload | 0;
        this._skipUTF8Validation = !!options.skipUTF8Validation;
        this[kWebSocket] = void 0;
        this._bufferedBytes = 0;
        this._buffers = [];
        this._headIndex = 0;
        this._compressed = false;
        this._payloadLength = 0;
        this._mask = void 0;
        this._fragmented = 0;
        this._masked = false;
        this._fin = false;
        this._opcode = 0;
        this._totalPayloadLength = 0;
        this._messageLength = 0;
        this._numFragments = 0;
        this._fragments = [];
        this._errored = false;
        this._loop = false;
        this._state = GET_INFO;
      }
      /**
       * Implements `Writable.prototype._write()`.
       *
       * @param {Buffer} chunk The chunk of data to write
       * @param {String} encoding The character encoding of `chunk`
       * @param {Function} cb Callback
       * @private
       */
      _write(chunk2, encoding, cb) {
        if (this._errored || this._opcode === 8 && this._state === GET_INFO) {
          cb();
          return;
        }
        if (this._maxBufferedChunks > 0 && this._buffers.length >= this._maxBufferedChunks) {
          cb(
            this.createError(
              RangeError,
              "Too many buffered chunks",
              false,
              1008,
              "WS_ERR_TOO_MANY_BUFFERED_PARTS"
            )
          );
          return;
        }
        this._bufferedBytes += chunk2.length;
        this._buffers.push(chunk2);
        this.startLoop(cb);
      }
      /**
       * Consumes `n` bytes from the buffered data.
       *
       * @param {Number} n The number of bytes to consume
       * @return {Buffer} The consumed bytes
       * @private
       */
      consume(n) {
        this._bufferedBytes -= n;
        const head = this._buffers[this._headIndex];
        if (n === head.length) {
          this._headIndex++;
          if (!this._fin && !this._compressed && this._state === GET_DATA && head.length !== head.buffer.byteLength) {
            const dst2 = Buffer.allocUnsafeSlow(n);
            dst2.set(head);
            return dst2;
          }
          return head;
        }
        if (n < head.length) {
          this._buffers[this._headIndex] = new FastBuffer(
            head.buffer,
            head.byteOffset + n,
            head.length - n
          );
          if (!this._fin && !this._compressed && this._state === GET_DATA) {
            const dst2 = Buffer.allocUnsafeSlow(n);
            dst2.set(new Uint8Array(head.buffer, head.byteOffset, n));
            return dst2;
          }
          return new FastBuffer(head.buffer, head.byteOffset, n);
        }
        let dst;
        if (!this._fin && !this._compressed && this._state === GET_DATA) {
          dst = Buffer.allocUnsafeSlow(n);
        } else {
          dst = Buffer.allocUnsafe(n);
        }
        do {
          const buf2 = this._buffers[this._headIndex];
          const offset = dst.length - n;
          if (n >= buf2.length) {
            dst.set(buf2, offset);
            this._headIndex++;
          } else {
            dst.set(new Uint8Array(buf2.buffer, buf2.byteOffset, n), offset);
            this._buffers[this._headIndex] = new FastBuffer(
              buf2.buffer,
              buf2.byteOffset + n,
              buf2.length - n
            );
          }
          n -= buf2.length;
        } while (n > 0);
        return dst;
      }
      /**
       * Flushes already consumed buffers.
       *
       * @private
       */
      flushConsumedBuffers() {
        if (this._headIndex === 0) return;
        this._buffers.splice(0, this._headIndex);
        this._headIndex = 0;
      }
      /**
       * Starts the parsing loop.
       *
       * @param {Function} cb Callback
       * @private
       */
      startLoop(cb) {
        this._loop = true;
        do {
          switch (this._state) {
            case GET_INFO:
              this.getInfo(cb);
              break;
            case GET_PAYLOAD_LENGTH_16:
              this.getPayloadLength16(cb);
              break;
            case GET_PAYLOAD_LENGTH_64:
              this.getPayloadLength64(cb);
              break;
            case GET_MASK:
              this.getMask();
              break;
            case GET_DATA:
              this.getData(cb);
              break;
            case INFLATING:
            case DEFER_EVENT:
              this.flushConsumedBuffers();
              this._loop = false;
              return;
          }
        } while (this._loop);
        this.flushConsumedBuffers();
        if (!this._errored) cb();
      }
      /**
       * Reads the first two bytes of a frame.
       *
       * @param {Function} cb Callback
       * @private
       */
      getInfo(cb) {
        if (this._bufferedBytes < 2) {
          this._loop = false;
          return;
        }
        let buf2 = this._buffers[this._headIndex];
        if (buf2.length > 2) {
          this._bufferedBytes -= 2;
          this._buffers[this._headIndex] = new FastBuffer(
            buf2.buffer,
            buf2.byteOffset + 2,
            buf2.length - 2
          );
        } else {
          buf2 = this.consume(2);
        }
        if ((buf2[0] & 48) !== 0) {
          const error = this.createError(
            RangeError,
            "RSV2 and RSV3 must be clear",
            true,
            1002,
            "WS_ERR_UNEXPECTED_RSV_2_3"
          );
          cb(error);
          return;
        }
        const compressed = (buf2[0] & 64) === 64;
        if (compressed && !this._extensions[PerMessageDeflate2.extensionName]) {
          const error = this.createError(
            RangeError,
            "RSV1 must be clear",
            true,
            1002,
            "WS_ERR_UNEXPECTED_RSV_1"
          );
          cb(error);
          return;
        }
        this._fin = (buf2[0] & 128) === 128;
        this._opcode = buf2[0] & 15;
        this._payloadLength = buf2[1] & 127;
        if (this._opcode === 0) {
          if (compressed) {
            const error = this.createError(
              RangeError,
              "RSV1 must be clear",
              true,
              1002,
              "WS_ERR_UNEXPECTED_RSV_1"
            );
            cb(error);
            return;
          }
          if (!this._fragmented) {
            const error = this.createError(
              RangeError,
              "invalid opcode 0",
              true,
              1002,
              "WS_ERR_INVALID_OPCODE"
            );
            cb(error);
            return;
          }
          this._opcode = this._fragmented;
        } else if (this._opcode === 1 || this._opcode === 2) {
          if (this._fragmented) {
            const error = this.createError(
              RangeError,
              `invalid opcode ${this._opcode}`,
              true,
              1002,
              "WS_ERR_INVALID_OPCODE"
            );
            cb(error);
            return;
          }
          this._compressed = compressed;
        } else if (this._opcode > 7 && this._opcode < 11) {
          if (!this._fin) {
            const error = this.createError(
              RangeError,
              "FIN must be set",
              true,
              1002,
              "WS_ERR_EXPECTED_FIN"
            );
            cb(error);
            return;
          }
          if (compressed) {
            const error = this.createError(
              RangeError,
              "RSV1 must be clear",
              true,
              1002,
              "WS_ERR_UNEXPECTED_RSV_1"
            );
            cb(error);
            return;
          }
          if (this._payloadLength > 125 || this._opcode === 8 && this._payloadLength === 1) {
            const error = this.createError(
              RangeError,
              `invalid payload length ${this._payloadLength}`,
              true,
              1002,
              "WS_ERR_INVALID_CONTROL_PAYLOAD_LENGTH"
            );
            cb(error);
            return;
          }
        } else {
          const error = this.createError(
            RangeError,
            `invalid opcode ${this._opcode}`,
            true,
            1002,
            "WS_ERR_INVALID_OPCODE"
          );
          cb(error);
          return;
        }
        if (!this._fin && !this._fragmented) this._fragmented = this._opcode;
        this._masked = (buf2[1] & 128) === 128;
        if (this._isServer) {
          if (!this._masked) {
            const error = this.createError(
              RangeError,
              "MASK must be set",
              true,
              1002,
              "WS_ERR_EXPECTED_MASK"
            );
            cb(error);
            return;
          }
        } else if (this._masked) {
          const error = this.createError(
            RangeError,
            "MASK must be clear",
            true,
            1002,
            "WS_ERR_UNEXPECTED_MASK"
          );
          cb(error);
          return;
        }
        if (this._payloadLength === 126) this._state = GET_PAYLOAD_LENGTH_16;
        else if (this._payloadLength === 127) this._state = GET_PAYLOAD_LENGTH_64;
        else this.haveLength(cb);
      }
      /**
       * Gets extended payload length (7+16).
       *
       * @param {Function} cb Callback
       * @private
       */
      getPayloadLength16(cb) {
        if (this._bufferedBytes < 2) {
          this._loop = false;
          return;
        }
        this._payloadLength = this.consume(2).readUInt16BE(0);
        this.haveLength(cb);
      }
      /**
       * Gets extended payload length (7+64).
       *
       * @param {Function} cb Callback
       * @private
       */
      getPayloadLength64(cb) {
        if (this._bufferedBytes < 8) {
          this._loop = false;
          return;
        }
        const buf2 = this.consume(8);
        const num2 = buf2.readUInt32BE(0);
        if (num2 > Math.pow(2, 53 - 32) - 1) {
          const error = this.createError(
            RangeError,
            "Unsupported WebSocket frame: payload length > 2^53 - 1",
            false,
            1009,
            "WS_ERR_UNSUPPORTED_DATA_PAYLOAD_LENGTH"
          );
          cb(error);
          return;
        }
        this._payloadLength = num2 * Math.pow(2, 32) + buf2.readUInt32BE(4);
        this.haveLength(cb);
      }
      /**
       * Payload length has been read.
       *
       * @param {Function} cb Callback
       * @private
       */
      haveLength(cb) {
        if (this._payloadLength && this._opcode < 8) {
          this._totalPayloadLength += this._payloadLength;
          if (this._totalPayloadLength > this._maxPayload && this._maxPayload > 0) {
            const error = this.createError(
              RangeError,
              "Max payload size exceeded",
              false,
              1009,
              "WS_ERR_UNSUPPORTED_MESSAGE_LENGTH"
            );
            cb(error);
            return;
          }
        }
        if (this._masked) this._state = GET_MASK;
        else this._state = GET_DATA;
      }
      /**
       * Reads mask bytes.
       *
       * @private
       */
      getMask() {
        if (this._bufferedBytes < 4) {
          this._loop = false;
          return;
        }
        this._mask = this.consume(4);
        this._state = GET_DATA;
      }
      /**
       * Reads data bytes.
       *
       * @param {Function} cb Callback
       * @private
       */
      getData(cb) {
        let data = EMPTY_BUFFER;
        if (this._payloadLength) {
          if (this._bufferedBytes < this._payloadLength) {
            this._loop = false;
            return;
          }
          data = this.consume(this._payloadLength);
          if (this._masked && (this._mask[0] | this._mask[1] | this._mask[2] | this._mask[3]) !== 0) {
            unmask(data, this._mask);
          }
        }
        this._mask = void 0;
        if (this._opcode > 7) {
          this.controlMessage(data, cb);
          return;
        }
        if (this._maxFragments > 0 && ++this._numFragments > this._maxFragments) {
          const error = this.createError(
            RangeError,
            "Too many message fragments",
            false,
            1008,
            "WS_ERR_TOO_MANY_BUFFERED_PARTS"
          );
          cb(error);
          return;
        }
        if (this._compressed) {
          this._state = INFLATING;
          this.decompress(data, cb);
          return;
        }
        if (data.length) {
          this._messageLength = this._totalPayloadLength;
          this._fragments.push(data);
        }
        this.dataMessage(cb);
      }
      /**
       * Decompresses data.
       *
       * @param {Buffer} data Compressed data
       * @param {Function} cb Callback
       * @private
       */
      decompress(data, cb) {
        const perMessageDeflate = this._extensions[PerMessageDeflate2.extensionName];
        perMessageDeflate.decompress(data, this._fin, (err, buf2) => {
          if (err) return cb(err);
          if (buf2.length) {
            this._messageLength += buf2.length;
            if (this._messageLength > this._maxPayload && this._maxPayload > 0) {
              const error = this.createError(
                RangeError,
                "Max payload size exceeded",
                false,
                1009,
                "WS_ERR_UNSUPPORTED_MESSAGE_LENGTH"
              );
              cb(error);
              return;
            }
            this._fragments.push(buf2);
          }
          this.dataMessage(cb);
          if (this._state === GET_INFO) this.startLoop(cb);
        });
      }
      /**
       * Handles a data message.
       *
       * @param {Function} cb Callback
       * @private
       */
      dataMessage(cb) {
        if (!this._fin) {
          this._state = GET_INFO;
          return;
        }
        const messageLength = this._messageLength;
        const fragments = this._fragments;
        this._totalPayloadLength = 0;
        this._messageLength = 0;
        this._fragmented = 0;
        this._numFragments = 0;
        this._fragments = [];
        if (this._opcode === 2) {
          let data;
          if (this._binaryType === "nodebuffer") {
            data = concat(fragments, messageLength);
          } else if (this._binaryType === "arraybuffer") {
            data = toArrayBuffer(concat(fragments, messageLength));
          } else if (this._binaryType === "blob") {
            data = new Blob(fragments);
          } else {
            data = fragments;
          }
          if (this._allowSynchronousEvents) {
            this.emit("message", data, true);
            this._state = GET_INFO;
          } else {
            this._state = DEFER_EVENT;
            setImmediate(() => {
              this.emit("message", data, true);
              this._state = GET_INFO;
              this.startLoop(cb);
            });
          }
        } else {
          const buf2 = concat(fragments, messageLength);
          if (!this._skipUTF8Validation && !isValidUTF8(buf2)) {
            const error = this.createError(
              Error,
              "invalid UTF-8 sequence",
              true,
              1007,
              "WS_ERR_INVALID_UTF8"
            );
            cb(error);
            return;
          }
          if (this._state === INFLATING || this._allowSynchronousEvents) {
            this.emit("message", buf2, false);
            this._state = GET_INFO;
          } else {
            this._state = DEFER_EVENT;
            setImmediate(() => {
              this.emit("message", buf2, false);
              this._state = GET_INFO;
              this.startLoop(cb);
            });
          }
        }
      }
      /**
       * Handles a control message.
       *
       * @param {Buffer} data Data to handle
       * @return {(Error|RangeError|undefined)} A possible error
       * @private
       */
      controlMessage(data, cb) {
        if (this._opcode === 8) {
          if (data.length === 0) {
            this._loop = false;
            this.emit("conclude", 1005, EMPTY_BUFFER);
            this.end();
          } else {
            const code = data.readUInt16BE(0);
            if (!isValidStatusCode(code)) {
              const error = this.createError(
                RangeError,
                `invalid status code ${code}`,
                true,
                1002,
                "WS_ERR_INVALID_CLOSE_CODE"
              );
              cb(error);
              return;
            }
            const buf2 = new FastBuffer(
              data.buffer,
              data.byteOffset + 2,
              data.length - 2
            );
            if (!this._skipUTF8Validation && !isValidUTF8(buf2)) {
              const error = this.createError(
                Error,
                "invalid UTF-8 sequence",
                true,
                1007,
                "WS_ERR_INVALID_UTF8"
              );
              cb(error);
              return;
            }
            this._loop = false;
            this.emit("conclude", code, buf2);
            this.end();
          }
          this._state = GET_INFO;
          return;
        }
        if (this._allowSynchronousEvents) {
          this.emit(this._opcode === 9 ? "ping" : "pong", data);
          this._state = GET_INFO;
        } else {
          this._state = DEFER_EVENT;
          setImmediate(() => {
            this.emit(this._opcode === 9 ? "ping" : "pong", data);
            this._state = GET_INFO;
            this.startLoop(cb);
          });
        }
      }
      /**
       * Builds an error object.
       *
       * @param {function(new:Error|RangeError)} ErrorCtor The error constructor
       * @param {String} message The error message
       * @param {Boolean} prefix Specifies whether or not to add a default prefix to
       *     `message`
       * @param {Number} statusCode The status code
       * @param {String} errorCode The exposed error code
       * @return {(Error|RangeError)} The error
       * @private
       */
      createError(ErrorCtor, message, prefix, statusCode, errorCode) {
        this._loop = false;
        this._errored = true;
        const err = new ErrorCtor(
          prefix ? `Invalid WebSocket frame: ${message}` : message
        );
        Error.captureStackTrace(err, this.createError);
        err.code = errorCode;
        err[kStatusCode] = statusCode;
        return err;
      }
    };
    module.exports = Receiver2;
  }
});

// node_modules/ws/lib/sender.js
var require_sender = __commonJS({
  "node_modules/ws/lib/sender.js"(exports, module) {
    "use strict";
    var { Duplex } = __require("stream");
    var { randomFillSync } = __require("crypto");
    var {
      types: { isUint8Array }
    } = __require("util");
    var PerMessageDeflate2 = require_permessage_deflate();
    var { EMPTY_BUFFER, kWebSocket, NOOP } = require_constants();
    var { isBlob, isValidStatusCode } = require_validation();
    var { mask: applyMask, toBuffer } = require_buffer_util();
    var kByteLength = /* @__PURE__ */ Symbol("kByteLength");
    var maskBuffer = Buffer.alloc(4);
    var RANDOM_POOL_SIZE = 8 * 1024;
    var randomPool;
    var randomPoolPointer = RANDOM_POOL_SIZE;
    var DEFAULT = 0;
    var DEFLATING = 1;
    var GET_BLOB_DATA = 2;
    var Sender2 = class _Sender {
      /**
       * Creates a Sender instance.
       *
       * @param {Duplex} socket The connection socket
       * @param {Object} [extensions] An object containing the negotiated extensions
       * @param {Function} [generateMask] The function used to generate the masking
       *     key
       */
      constructor(socket, extensions, generateMask) {
        this._extensions = extensions || {};
        if (generateMask) {
          this._generateMask = generateMask;
          this._maskBuffer = Buffer.alloc(4);
        }
        this._socket = socket;
        this._firstFragment = true;
        this._compress = false;
        this._bufferedBytes = 0;
        this._queue = [];
        this._state = DEFAULT;
        this.onerror = NOOP;
        this[kWebSocket] = void 0;
      }
      /**
       * Frames a piece of data according to the HyBi WebSocket protocol.
       *
       * @param {(Buffer|String)} data The data to frame
       * @param {Object} options Options object
       * @param {Boolean} [options.fin=false] Specifies whether or not to set the
       *     FIN bit
       * @param {Function} [options.generateMask] The function used to generate the
       *     masking key
       * @param {Boolean} [options.mask=false] Specifies whether or not to mask
       *     `data`
       * @param {Buffer} [options.maskBuffer] The buffer used to store the masking
       *     key
       * @param {Number} options.opcode The opcode
       * @param {Boolean} [options.readOnly=false] Specifies whether `data` can be
       *     modified
       * @param {Boolean} [options.rsv1=false] Specifies whether or not to set the
       *     RSV1 bit
       * @return {(Buffer|String)[]} The framed data
       * @public
       */
      static frame(data, options) {
        let mask;
        let merge = false;
        let offset = 2;
        let skipMasking = false;
        if (options.mask) {
          mask = options.maskBuffer || maskBuffer;
          if (options.generateMask) {
            options.generateMask(mask);
          } else {
            if (randomPoolPointer === RANDOM_POOL_SIZE) {
              if (randomPool === void 0) {
                randomPool = Buffer.alloc(RANDOM_POOL_SIZE);
              }
              randomFillSync(randomPool, 0, RANDOM_POOL_SIZE);
              randomPoolPointer = 0;
            }
            mask[0] = randomPool[randomPoolPointer++];
            mask[1] = randomPool[randomPoolPointer++];
            mask[2] = randomPool[randomPoolPointer++];
            mask[3] = randomPool[randomPoolPointer++];
          }
          skipMasking = (mask[0] | mask[1] | mask[2] | mask[3]) === 0;
          offset = 6;
        }
        let dataLength;
        if (typeof data === "string") {
          if ((!options.mask || skipMasking) && options[kByteLength] !== void 0) {
            dataLength = options[kByteLength];
          } else {
            data = Buffer.from(data);
            dataLength = data.length;
          }
        } else {
          dataLength = data.length;
          merge = options.mask && options.readOnly && !skipMasking;
        }
        let payloadLength = dataLength;
        if (dataLength >= 65536) {
          offset += 8;
          payloadLength = 127;
        } else if (dataLength > 125) {
          offset += 2;
          payloadLength = 126;
        }
        const target = Buffer.allocUnsafe(merge ? dataLength + offset : offset);
        target[0] = options.fin ? options.opcode | 128 : options.opcode;
        if (options.rsv1) target[0] |= 64;
        target[1] = payloadLength;
        if (payloadLength === 126) {
          target.writeUInt16BE(dataLength, 2);
        } else if (payloadLength === 127) {
          target[2] = target[3] = 0;
          target.writeUIntBE(dataLength, 4, 6);
        }
        if (!options.mask) {
          return dataLength ? [target, data] : [target];
        }
        target[1] |= 128;
        target[offset - 4] = mask[0];
        target[offset - 3] = mask[1];
        target[offset - 2] = mask[2];
        target[offset - 1] = mask[3];
        if (!dataLength) return [target];
        if (skipMasking) return [target, data];
        if (merge) {
          applyMask(data, mask, target, offset, dataLength);
          return [target];
        }
        applyMask(data, mask, data, 0, dataLength);
        return [target, data];
      }
      /**
       * Sends a close message to the other peer.
       *
       * @param {Number} [code] The status code component of the body
       * @param {(String|Buffer)} [data] The message component of the body
       * @param {Boolean} [mask=false] Specifies whether or not to mask the message
       * @param {Function} [cb] Callback
       * @public
       */
      close(code, data, mask, cb) {
        let buf2;
        if (code === void 0) {
          buf2 = EMPTY_BUFFER;
        } else if (typeof code !== "number" || !isValidStatusCode(code)) {
          throw new TypeError("First argument must be a valid error code number");
        } else if (data === void 0 || !data.length) {
          buf2 = Buffer.allocUnsafe(2);
          buf2.writeUInt16BE(code, 0);
        } else {
          const length = Buffer.byteLength(data);
          if (length > 123) {
            throw new RangeError("The message must not be greater than 123 bytes");
          }
          buf2 = Buffer.allocUnsafe(2 + length);
          buf2.writeUInt16BE(code, 0);
          if (typeof data === "string") {
            buf2.write(data, 2);
          } else if (isUint8Array(data)) {
            buf2.set(data, 2);
          } else {
            throw new TypeError("Second argument must be a string or a Uint8Array");
          }
        }
        const options = {
          [kByteLength]: buf2.length,
          fin: true,
          generateMask: this._generateMask,
          mask,
          maskBuffer: this._maskBuffer,
          opcode: 8,
          readOnly: false,
          rsv1: false
        };
        if (this._state !== DEFAULT) {
          this.enqueue([this.dispatch, buf2, false, options, cb]);
        } else {
          this.sendFrame(_Sender.frame(buf2, options), cb);
        }
      }
      /**
       * Sends a ping message to the other peer.
       *
       * @param {*} data The message to send
       * @param {Boolean} [mask=false] Specifies whether or not to mask `data`
       * @param {Function} [cb] Callback
       * @public
       */
      ping(data, mask, cb) {
        let byteLength;
        let readOnly;
        if (typeof data === "string") {
          byteLength = Buffer.byteLength(data);
          readOnly = false;
        } else if (isBlob(data)) {
          byteLength = data.size;
          readOnly = false;
        } else {
          data = toBuffer(data);
          byteLength = data.length;
          readOnly = toBuffer.readOnly;
        }
        if (byteLength > 125) {
          throw new RangeError("The data size must not be greater than 125 bytes");
        }
        const options = {
          [kByteLength]: byteLength,
          fin: true,
          generateMask: this._generateMask,
          mask,
          maskBuffer: this._maskBuffer,
          opcode: 9,
          readOnly,
          rsv1: false
        };
        if (isBlob(data)) {
          if (this._state !== DEFAULT) {
            this.enqueue([this.getBlobData, data, false, options, cb]);
          } else {
            this.getBlobData(data, false, options, cb);
          }
        } else if (this._state !== DEFAULT) {
          this.enqueue([this.dispatch, data, false, options, cb]);
        } else {
          this.sendFrame(_Sender.frame(data, options), cb);
        }
      }
      /**
       * Sends a pong message to the other peer.
       *
       * @param {*} data The message to send
       * @param {Boolean} [mask=false] Specifies whether or not to mask `data`
       * @param {Function} [cb] Callback
       * @public
       */
      pong(data, mask, cb) {
        let byteLength;
        let readOnly;
        if (typeof data === "string") {
          byteLength = Buffer.byteLength(data);
          readOnly = false;
        } else if (isBlob(data)) {
          byteLength = data.size;
          readOnly = false;
        } else {
          data = toBuffer(data);
          byteLength = data.length;
          readOnly = toBuffer.readOnly;
        }
        if (byteLength > 125) {
          throw new RangeError("The data size must not be greater than 125 bytes");
        }
        const options = {
          [kByteLength]: byteLength,
          fin: true,
          generateMask: this._generateMask,
          mask,
          maskBuffer: this._maskBuffer,
          opcode: 10,
          readOnly,
          rsv1: false
        };
        if (isBlob(data)) {
          if (this._state !== DEFAULT) {
            this.enqueue([this.getBlobData, data, false, options, cb]);
          } else {
            this.getBlobData(data, false, options, cb);
          }
        } else if (this._state !== DEFAULT) {
          this.enqueue([this.dispatch, data, false, options, cb]);
        } else {
          this.sendFrame(_Sender.frame(data, options), cb);
        }
      }
      /**
       * Sends a data message to the other peer.
       *
       * @param {*} data The message to send
       * @param {Object} options Options object
       * @param {Boolean} [options.binary=false] Specifies whether `data` is binary
       *     or text
       * @param {Boolean} [options.compress=false] Specifies whether or not to
       *     compress `data`
       * @param {Boolean} [options.fin=false] Specifies whether the fragment is the
       *     last one
       * @param {Boolean} [options.mask=false] Specifies whether or not to mask
       *     `data`
       * @param {Function} [cb] Callback
       * @public
       */
      send(data, options, cb) {
        const perMessageDeflate = this._extensions[PerMessageDeflate2.extensionName];
        let opcode = options.binary ? 2 : 1;
        let rsv1 = options.compress;
        let byteLength;
        let readOnly;
        if (typeof data === "string") {
          byteLength = Buffer.byteLength(data);
          readOnly = false;
        } else if (isBlob(data)) {
          byteLength = data.size;
          readOnly = false;
        } else {
          data = toBuffer(data);
          byteLength = data.length;
          readOnly = toBuffer.readOnly;
        }
        if (this._firstFragment) {
          this._firstFragment = false;
          if (rsv1 && perMessageDeflate && perMessageDeflate.params[perMessageDeflate._isServer ? "server_no_context_takeover" : "client_no_context_takeover"]) {
            rsv1 = byteLength >= perMessageDeflate._threshold;
          }
          this._compress = rsv1;
        } else {
          rsv1 = false;
          opcode = 0;
        }
        if (options.fin) this._firstFragment = true;
        const opts = {
          [kByteLength]: byteLength,
          fin: options.fin,
          generateMask: this._generateMask,
          mask: options.mask,
          maskBuffer: this._maskBuffer,
          opcode,
          readOnly,
          rsv1
        };
        if (isBlob(data)) {
          if (this._state !== DEFAULT) {
            this.enqueue([this.getBlobData, data, this._compress, opts, cb]);
          } else {
            this.getBlobData(data, this._compress, opts, cb);
          }
        } else if (this._state !== DEFAULT) {
          this.enqueue([this.dispatch, data, this._compress, opts, cb]);
        } else {
          this.dispatch(data, this._compress, opts, cb);
        }
      }
      /**
       * Gets the contents of a blob as binary data.
       *
       * @param {Blob} blob The blob
       * @param {Boolean} [compress=false] Specifies whether or not to compress
       *     the data
       * @param {Object} options Options object
       * @param {Boolean} [options.fin=false] Specifies whether or not to set the
       *     FIN bit
       * @param {Function} [options.generateMask] The function used to generate the
       *     masking key
       * @param {Boolean} [options.mask=false] Specifies whether or not to mask
       *     `data`
       * @param {Buffer} [options.maskBuffer] The buffer used to store the masking
       *     key
       * @param {Number} options.opcode The opcode
       * @param {Boolean} [options.readOnly=false] Specifies whether `data` can be
       *     modified
       * @param {Boolean} [options.rsv1=false] Specifies whether or not to set the
       *     RSV1 bit
       * @param {Function} [cb] Callback
       * @private
       */
      getBlobData(blob, compress, options, cb) {
        this._bufferedBytes += options[kByteLength];
        this._state = GET_BLOB_DATA;
        blob.arrayBuffer().then((arrayBuffer) => {
          if (this._socket.destroyed) {
            const err = new Error(
              "The socket was closed while the blob was being read"
            );
            process.nextTick(callCallbacks, this, err, cb);
            return;
          }
          this._bufferedBytes -= options[kByteLength];
          const data = toBuffer(arrayBuffer);
          if (!compress) {
            this._state = DEFAULT;
            this.sendFrame(_Sender.frame(data, options), cb);
            this.dequeue();
          } else {
            this.dispatch(data, compress, options, cb);
          }
        }).catch((err) => {
          process.nextTick(onError, this, err, cb);
        });
      }
      /**
       * Dispatches a message.
       *
       * @param {(Buffer|String)} data The message to send
       * @param {Boolean} [compress=false] Specifies whether or not to compress
       *     `data`
       * @param {Object} options Options object
       * @param {Boolean} [options.fin=false] Specifies whether or not to set the
       *     FIN bit
       * @param {Function} [options.generateMask] The function used to generate the
       *     masking key
       * @param {Boolean} [options.mask=false] Specifies whether or not to mask
       *     `data`
       * @param {Buffer} [options.maskBuffer] The buffer used to store the masking
       *     key
       * @param {Number} options.opcode The opcode
       * @param {Boolean} [options.readOnly=false] Specifies whether `data` can be
       *     modified
       * @param {Boolean} [options.rsv1=false] Specifies whether or not to set the
       *     RSV1 bit
       * @param {Function} [cb] Callback
       * @private
       */
      dispatch(data, compress, options, cb) {
        if (!compress) {
          this.sendFrame(_Sender.frame(data, options), cb);
          return;
        }
        const perMessageDeflate = this._extensions[PerMessageDeflate2.extensionName];
        this._bufferedBytes += options[kByteLength];
        this._state = DEFLATING;
        perMessageDeflate.compress(data, options.fin, (_, buf2) => {
          if (this._socket.destroyed) {
            const err = new Error(
              "The socket was closed while data was being compressed"
            );
            callCallbacks(this, err, cb);
            return;
          }
          this._bufferedBytes -= options[kByteLength];
          this._state = DEFAULT;
          options.readOnly = false;
          this.sendFrame(_Sender.frame(buf2, options), cb);
          this.dequeue();
        });
      }
      /**
       * Executes queued send operations.
       *
       * @private
       */
      dequeue() {
        while (this._state === DEFAULT && this._queue.length) {
          const params = this._queue.shift();
          this._bufferedBytes -= params[3][kByteLength];
          Reflect.apply(params[0], this, params.slice(1));
        }
      }
      /**
       * Enqueues a send operation.
       *
       * @param {Array} params Send operation parameters.
       * @private
       */
      enqueue(params) {
        this._bufferedBytes += params[3][kByteLength];
        this._queue.push(params);
      }
      /**
       * Sends a frame.
       *
       * @param {(Buffer | String)[]} list The frame to send
       * @param {Function} [cb] Callback
       * @private
       */
      sendFrame(list2, cb) {
        if (list2.length === 2) {
          this._socket.cork();
          this._socket.write(list2[0]);
          this._socket.write(list2[1], cb);
          this._socket.uncork();
        } else {
          this._socket.write(list2[0], cb);
        }
      }
    };
    module.exports = Sender2;
    function callCallbacks(sender, err, cb) {
      if (typeof cb === "function") cb(err);
      for (let i = 0; i < sender._queue.length; i++) {
        const params = sender._queue[i];
        const callback = params[params.length - 1];
        if (typeof callback === "function") callback(err);
      }
    }
    function onError(sender, err, cb) {
      callCallbacks(sender, err, cb);
      sender.onerror(err);
    }
  }
});

// node_modules/ws/lib/event-target.js
var require_event_target = __commonJS({
  "node_modules/ws/lib/event-target.js"(exports, module) {
    "use strict";
    var { kForOnEventAttribute, kListener } = require_constants();
    var kCode = /* @__PURE__ */ Symbol("kCode");
    var kData = /* @__PURE__ */ Symbol("kData");
    var kError = /* @__PURE__ */ Symbol("kError");
    var kMessage = /* @__PURE__ */ Symbol("kMessage");
    var kReason = /* @__PURE__ */ Symbol("kReason");
    var kTarget = /* @__PURE__ */ Symbol("kTarget");
    var kType = /* @__PURE__ */ Symbol("kType");
    var kWasClean = /* @__PURE__ */ Symbol("kWasClean");
    var Event = class {
      /**
       * Create a new `Event`.
       *
       * @param {String} type The name of the event
       * @throws {TypeError} If the `type` argument is not specified
       */
      constructor(type) {
        this[kTarget] = null;
        this[kType] = type;
      }
      /**
       * @type {*}
       */
      get target() {
        return this[kTarget];
      }
      /**
       * @type {String}
       */
      get type() {
        return this[kType];
      }
    };
    Object.defineProperty(Event.prototype, "target", { enumerable: true });
    Object.defineProperty(Event.prototype, "type", { enumerable: true });
    var CloseEvent = class extends Event {
      /**
       * Create a new `CloseEvent`.
       *
       * @param {String} type The name of the event
       * @param {Object} [options] A dictionary object that allows for setting
       *     attributes via object members of the same name
       * @param {Number} [options.code=0] The status code explaining why the
       *     connection was closed
       * @param {String} [options.reason=''] A human-readable string explaining why
       *     the connection was closed
       * @param {Boolean} [options.wasClean=false] Indicates whether or not the
       *     connection was cleanly closed
       */
      constructor(type, options = {}) {
        super(type);
        this[kCode] = options.code === void 0 ? 0 : options.code;
        this[kReason] = options.reason === void 0 ? "" : options.reason;
        this[kWasClean] = options.wasClean === void 0 ? false : options.wasClean;
      }
      /**
       * @type {Number}
       */
      get code() {
        return this[kCode];
      }
      /**
       * @type {String}
       */
      get reason() {
        return this[kReason];
      }
      /**
       * @type {Boolean}
       */
      get wasClean() {
        return this[kWasClean];
      }
    };
    Object.defineProperty(CloseEvent.prototype, "code", { enumerable: true });
    Object.defineProperty(CloseEvent.prototype, "reason", { enumerable: true });
    Object.defineProperty(CloseEvent.prototype, "wasClean", { enumerable: true });
    var ErrorEvent = class extends Event {
      /**
       * Create a new `ErrorEvent`.
       *
       * @param {String} type The name of the event
       * @param {Object} [options] A dictionary object that allows for setting
       *     attributes via object members of the same name
       * @param {*} [options.error=null] The error that generated this event
       * @param {String} [options.message=''] The error message
       */
      constructor(type, options = {}) {
        super(type);
        this[kError] = options.error === void 0 ? null : options.error;
        this[kMessage] = options.message === void 0 ? "" : options.message;
      }
      /**
       * @type {*}
       */
      get error() {
        return this[kError];
      }
      /**
       * @type {String}
       */
      get message() {
        return this[kMessage];
      }
    };
    Object.defineProperty(ErrorEvent.prototype, "error", { enumerable: true });
    Object.defineProperty(ErrorEvent.prototype, "message", { enumerable: true });
    var MessageEvent = class extends Event {
      /**
       * Create a new `MessageEvent`.
       *
       * @param {String} type The name of the event
       * @param {Object} [options] A dictionary object that allows for setting
       *     attributes via object members of the same name
       * @param {*} [options.data=null] The message content
       */
      constructor(type, options = {}) {
        super(type);
        this[kData] = options.data === void 0 ? null : options.data;
      }
      /**
       * @type {*}
       */
      get data() {
        return this[kData];
      }
    };
    Object.defineProperty(MessageEvent.prototype, "data", { enumerable: true });
    var EventTarget = {
      /**
       * Register an event listener.
       *
       * @param {String} type A string representing the event type to listen for
       * @param {(Function|Object)} handler The listener to add
       * @param {Object} [options] An options object specifies characteristics about
       *     the event listener
       * @param {Boolean} [options.once=false] A `Boolean` indicating that the
       *     listener should be invoked at most once after being added. If `true`,
       *     the listener would be automatically removed when invoked.
       * @public
       */
      addEventListener(type, handler, options = {}) {
        for (const listener of this.listeners(type)) {
          if (!options[kForOnEventAttribute] && listener[kListener] === handler && !listener[kForOnEventAttribute]) {
            return;
          }
        }
        let wrapper;
        if (type === "message") {
          wrapper = function onMessage(data, isBinary) {
            const event = new MessageEvent("message", {
              data: isBinary ? data : data.toString()
            });
            event[kTarget] = this;
            callListener(handler, this, event);
          };
        } else if (type === "close") {
          wrapper = function onClose(code, message) {
            const event = new CloseEvent("close", {
              code,
              reason: message.toString(),
              wasClean: this._closeFrameReceived && this._closeFrameSent
            });
            event[kTarget] = this;
            callListener(handler, this, event);
          };
        } else if (type === "error") {
          wrapper = function onError(error) {
            const event = new ErrorEvent("error", {
              error,
              message: error.message
            });
            event[kTarget] = this;
            callListener(handler, this, event);
          };
        } else if (type === "open") {
          wrapper = function onOpen() {
            const event = new Event("open");
            event[kTarget] = this;
            callListener(handler, this, event);
          };
        } else {
          return;
        }
        wrapper[kForOnEventAttribute] = !!options[kForOnEventAttribute];
        wrapper[kListener] = handler;
        if (options.once) {
          this.once(type, wrapper);
        } else {
          this.on(type, wrapper);
        }
      },
      /**
       * Remove an event listener.
       *
       * @param {String} type A string representing the event type to remove
       * @param {(Function|Object)} handler The listener to remove
       * @public
       */
      removeEventListener(type, handler) {
        for (const listener of this.listeners(type)) {
          if (listener[kListener] === handler && !listener[kForOnEventAttribute]) {
            this.removeListener(type, listener);
            break;
          }
        }
      }
    };
    module.exports = {
      CloseEvent,
      ErrorEvent,
      Event,
      EventTarget,
      MessageEvent
    };
    function callListener(listener, thisArg, event) {
      if (typeof listener === "object" && listener.handleEvent) {
        listener.handleEvent.call(listener, event);
      } else {
        listener.call(thisArg, event);
      }
    }
  }
});

// node_modules/ws/lib/extension.js
var require_extension = __commonJS({
  "node_modules/ws/lib/extension.js"(exports, module) {
    "use strict";
    var { tokenChars } = require_validation();
    function push(dest, name, elem) {
      if (dest[name] === void 0) dest[name] = [elem];
      else dest[name].push(elem);
    }
    function parse(header) {
      const offers = /* @__PURE__ */ Object.create(null);
      let params = /* @__PURE__ */ Object.create(null);
      let mustUnescape = false;
      let isEscaping = false;
      let inQuotes = false;
      let extensionName;
      let paramName;
      let start = -1;
      let code = -1;
      let end = -1;
      let i = 0;
      for (; i < header.length; i++) {
        code = header.charCodeAt(i);
        if (extensionName === void 0) {
          if (end === -1 && tokenChars[code] === 1) {
            if (start === -1) start = i;
          } else if (i !== 0 && (code === 32 || code === 9)) {
            if (end === -1 && start !== -1) end = i;
          } else if (code === 59 || code === 44) {
            if (start === -1) {
              throw new SyntaxError(`Unexpected character at index ${i}`);
            }
            if (end === -1) end = i;
            const name = header.slice(start, end);
            if (code === 44) {
              push(offers, name, params);
              params = /* @__PURE__ */ Object.create(null);
            } else {
              extensionName = name;
            }
            start = end = -1;
          } else {
            throw new SyntaxError(`Unexpected character at index ${i}`);
          }
        } else if (paramName === void 0) {
          if (end === -1 && tokenChars[code] === 1) {
            if (start === -1) start = i;
          } else if (code === 32 || code === 9) {
            if (end === -1 && start !== -1) end = i;
          } else if (code === 59 || code === 44) {
            if (start === -1) {
              throw new SyntaxError(`Unexpected character at index ${i}`);
            }
            if (end === -1) end = i;
            push(params, header.slice(start, end), true);
            if (code === 44) {
              push(offers, extensionName, params);
              params = /* @__PURE__ */ Object.create(null);
              extensionName = void 0;
            }
            start = end = -1;
          } else if (code === 61 && start !== -1 && end === -1) {
            paramName = header.slice(start, i);
            start = end = -1;
          } else {
            throw new SyntaxError(`Unexpected character at index ${i}`);
          }
        } else {
          if (isEscaping) {
            if (tokenChars[code] !== 1) {
              throw new SyntaxError(`Unexpected character at index ${i}`);
            }
            if (start === -1) start = i;
            else if (!mustUnescape) mustUnescape = true;
            isEscaping = false;
          } else if (inQuotes) {
            if (tokenChars[code] === 1) {
              if (start === -1) start = i;
            } else if (code === 34 && start !== -1) {
              inQuotes = false;
              end = i;
            } else if (code === 92) {
              isEscaping = true;
            } else {
              throw new SyntaxError(`Unexpected character at index ${i}`);
            }
          } else if (code === 34 && header.charCodeAt(i - 1) === 61) {
            inQuotes = true;
          } else if (end === -1 && tokenChars[code] === 1) {
            if (start === -1) start = i;
          } else if (start !== -1 && (code === 32 || code === 9)) {
            if (end === -1) end = i;
          } else if (code === 59 || code === 44) {
            if (start === -1) {
              throw new SyntaxError(`Unexpected character at index ${i}`);
            }
            if (end === -1) end = i;
            let value = header.slice(start, end);
            if (mustUnescape) {
              value = value.replace(/\\/g, "");
              mustUnescape = false;
            }
            push(params, paramName, value);
            if (code === 44) {
              push(offers, extensionName, params);
              params = /* @__PURE__ */ Object.create(null);
              extensionName = void 0;
            }
            paramName = void 0;
            start = end = -1;
          } else {
            throw new SyntaxError(`Unexpected character at index ${i}`);
          }
        }
      }
      if (start === -1 || inQuotes || code === 32 || code === 9) {
        throw new SyntaxError("Unexpected end of input");
      }
      if (end === -1) end = i;
      const token = header.slice(start, end);
      if (extensionName === void 0) {
        push(offers, token, params);
      } else {
        if (paramName === void 0) {
          push(params, token, true);
        } else if (mustUnescape) {
          push(params, paramName, token.replace(/\\/g, ""));
        } else {
          push(params, paramName, token);
        }
        push(offers, extensionName, params);
      }
      return offers;
    }
    function format(extensions) {
      return Object.keys(extensions).map((extension2) => {
        let configurations = extensions[extension2];
        if (!Array.isArray(configurations)) configurations = [configurations];
        return configurations.map((params) => {
          return [extension2].concat(
            Object.keys(params).map((k) => {
              let values = params[k];
              if (!Array.isArray(values)) values = [values];
              return values.map((v) => v === true ? k : `${k}=${v}`).join("; ");
            })
          ).join("; ");
        }).join(", ");
      }).join(", ");
    }
    module.exports = { format, parse };
  }
});

// node_modules/ws/lib/websocket.js
var require_websocket = __commonJS({
  "node_modules/ws/lib/websocket.js"(exports, module) {
    "use strict";
    var EventEmitter = __require("events");
    var https = __require("https");
    var http2 = __require("http");
    var net = __require("net");
    var querystring = __require("querystring");
    var tls = __require("tls");
    var { randomBytes: randomBytes2, createHash: createHash2 } = __require("crypto");
    var { Duplex, Readable } = __require("stream");
    var { URL: URL2 } = __require("url");
    var PerMessageDeflate2 = require_permessage_deflate();
    var Receiver2 = require_receiver();
    var Sender2 = require_sender();
    var { isBlob } = require_validation();
    var {
      BINARY_TYPES,
      CLOSE_TIMEOUT,
      EMPTY_BUFFER,
      GUID,
      kForOnEventAttribute,
      kListener,
      kStatusCode,
      kWebSocket,
      NOOP
    } = require_constants();
    var {
      EventTarget: { addEventListener, removeEventListener }
    } = require_event_target();
    var { format, parse } = require_extension();
    var { toBuffer } = require_buffer_util();
    var kAborted = /* @__PURE__ */ Symbol("kAborted");
    var protocolVersions = [8, 13];
    var readyStates = ["CONNECTING", "OPEN", "CLOSING", "CLOSED"];
    var subprotocolRegex = /^[!#$%&'*+\-.0-9A-Z^_`|a-z~]+$/;
    var WebSocket2 = class _WebSocket extends EventEmitter {
      /**
       * Create a new `WebSocket`.
       *
       * @param {(String|URL)} address The URL to which to connect
       * @param {(String|String[])} [protocols] The subprotocols
       * @param {Object} [options] Connection options
       */
      constructor(address, protocols, options) {
        super();
        this._binaryType = BINARY_TYPES[0];
        this._closeCode = 1006;
        this._closeFrameReceived = false;
        this._closeFrameSent = false;
        this._closeMessage = EMPTY_BUFFER;
        this._closeTimer = null;
        this._errorEmitted = false;
        this._extensions = {};
        this._paused = false;
        this._protocol = "";
        this._readyState = _WebSocket.CONNECTING;
        this._receiver = null;
        this._sender = null;
        this._socket = null;
        if (address !== null) {
          this._bufferedAmount = 0;
          this._isServer = false;
          this._redirects = 0;
          if (protocols === void 0) {
            if (!options || options.protocols === void 0) {
              protocols = [];
            } else if (Array.isArray(options.protocols)) {
              protocols = options.protocols;
            } else {
              protocols = [options.protocols];
            }
          } else if (!Array.isArray(protocols)) {
            if (typeof protocols === "object" && protocols !== null) {
              options = protocols;
              if (options.protocols === void 0) {
                protocols = [];
              } else if (Array.isArray(options.protocols)) {
                protocols = options.protocols;
              } else {
                protocols = [options.protocols];
              }
            } else {
              protocols = [protocols];
            }
          }
          options = initAsClient(this, address, protocols, options);
        } else {
          this._isServer = true;
        }
        if (options.autoPong) {
          this._autoPong = true;
          this._autoPongComplete = () => autoPongComplete(this);
          this._pendingAutoPongs = 0;
          this._maxPendingAutoPongs = options.maxPendingAutoPongs | 0;
        }
        this._closeTimeout = options.closeTimeout;
      }
      /**
       * For historical reasons, the custom "nodebuffer" type is used by the default
       * instead of "blob".
       *
       * @type {String}
       */
      get binaryType() {
        return this._binaryType;
      }
      set binaryType(type) {
        if (!BINARY_TYPES.includes(type)) return;
        this._binaryType = type;
        if (this._receiver) this._receiver._binaryType = type;
      }
      /**
       * @type {Number}
       */
      get bufferedAmount() {
        if (!this._socket) return this._bufferedAmount;
        return this._socket._writableState.length + this._sender._bufferedBytes;
      }
      /**
       * @type {String}
       */
      get extensions() {
        return Object.keys(this._extensions).join();
      }
      /**
       * @type {Boolean}
       */
      get isPaused() {
        return this._paused;
      }
      /**
       * @type {Function}
       */
      /* istanbul ignore next */
      get onclose() {
        return null;
      }
      /**
       * @type {Function}
       */
      /* istanbul ignore next */
      get onerror() {
        return null;
      }
      /**
       * @type {Function}
       */
      /* istanbul ignore next */
      get onopen() {
        return null;
      }
      /**
       * @type {Function}
       */
      /* istanbul ignore next */
      get onmessage() {
        return null;
      }
      /**
       * @type {String}
       */
      get protocol() {
        return this._protocol;
      }
      /**
       * @type {Number}
       */
      get readyState() {
        return this._readyState;
      }
      /**
       * @type {String}
       */
      get url() {
        return this._url;
      }
      /**
       * Set up the socket and the internal resources.
       *
       * @param {Duplex} socket The network socket between the server and client
       * @param {Buffer} head The first packet of the upgraded stream
       * @param {Object} options Options object
       * @param {Boolean} [options.allowSynchronousEvents=false] Specifies whether
       *     any of the `'message'`, `'ping'`, and `'pong'` events can be emitted
       *     multiple times in the same tick
       * @param {Function} [options.generateMask] The function used to generate the
       *     masking key
       * @param {Number} [options.maxBufferedChunks=0] The maximum number of
       *     buffered data chunks
       * @param {Number} [options.maxFragments=0] The maximum number of message
       *     fragments
       * @param {Number} [options.maxPayload=0] The maximum allowed message size
       * @param {Boolean} [options.skipUTF8Validation=false] Specifies whether or
       *     not to skip UTF-8 validation for text and close messages
       * @private
       */
      setSocket(socket, head, options) {
        const receiver = new Receiver2({
          allowSynchronousEvents: options.allowSynchronousEvents,
          binaryType: this.binaryType,
          extensions: this._extensions,
          isServer: this._isServer,
          maxBufferedChunks: options.maxBufferedChunks,
          maxFragments: options.maxFragments,
          maxPayload: options.maxPayload,
          skipUTF8Validation: options.skipUTF8Validation
        });
        const sender = new Sender2(socket, this._extensions, options.generateMask);
        this._receiver = receiver;
        this._sender = sender;
        this._socket = socket;
        receiver[kWebSocket] = this;
        sender[kWebSocket] = this;
        socket[kWebSocket] = this;
        receiver.on("conclude", receiverOnConclude);
        receiver.on("drain", receiverOnDrain);
        receiver.on("error", receiverOnError);
        receiver.on("message", receiverOnMessage);
        receiver.on("ping", receiverOnPing);
        receiver.on("pong", receiverOnPong);
        sender.onerror = senderOnError;
        if (socket.setTimeout) socket.setTimeout(0);
        if (socket.setNoDelay) socket.setNoDelay();
        if (head.length > 0) socket.unshift(head);
        socket.on("close", socketOnClose);
        socket.on("data", socketOnData);
        socket.on("end", socketOnEnd);
        socket.on("error", socketOnError);
        this._readyState = _WebSocket.OPEN;
        this.emit("open");
      }
      /**
       * Emit the `'close'` event.
       *
       * @private
       */
      emitClose() {
        if (!this._socket) {
          this._readyState = _WebSocket.CLOSED;
          this.emit("close", this._closeCode, this._closeMessage);
          return;
        }
        if (this._extensions[PerMessageDeflate2.extensionName]) {
          this._extensions[PerMessageDeflate2.extensionName].cleanup();
        }
        this._receiver.removeAllListeners();
        this._readyState = _WebSocket.CLOSED;
        this.emit("close", this._closeCode, this._closeMessage);
      }
      /**
       * Start a closing handshake.
       *
       *          +----------+   +-----------+   +----------+
       *     - - -|ws.close()|-->|close frame|-->|ws.close()|- - -
       *    |     +----------+   +-----------+   +----------+     |
       *          +----------+   +-----------+         |
       * CLOSING  |ws.close()|<--|close frame|<--+-----+       CLOSING
       *          +----------+   +-----------+   |
       *    |           |                        |   +---+        |
       *                +------------------------+-->|fin| - - - -
       *    |         +---+                      |   +---+
       *     - - - - -|fin|<---------------------+
       *              +---+
       *
       * @param {Number} [code] Status code explaining why the connection is closing
       * @param {(String|Buffer)} [data] The reason why the connection is
       *     closing
       * @public
       */
      close(code, data) {
        if (this.readyState === _WebSocket.CLOSED) return;
        if (this.readyState === _WebSocket.CONNECTING) {
          const msg = "WebSocket was closed before the connection was established";
          abortHandshake(this, this._req, msg);
          return;
        }
        if (this.readyState === _WebSocket.CLOSING) {
          if (this._closeFrameSent && (this._closeFrameReceived || this._receiver._writableState.errorEmitted)) {
            this._socket.end();
          }
          return;
        }
        this._sender.close(code, data, !this._isServer, (err) => {
          if (err) return;
          this._closeFrameSent = true;
          if (this._closeFrameReceived || this._receiver._writableState.errorEmitted) {
            this._socket.end();
          }
        });
        this._readyState = _WebSocket.CLOSING;
        setCloseTimer(this);
      }
      /**
       * Pause the socket.
       *
       * @public
       */
      pause() {
        if (this.readyState === _WebSocket.CONNECTING || this.readyState === _WebSocket.CLOSED) {
          return;
        }
        this._paused = true;
        this._socket.pause();
      }
      /**
       * Send a ping.
       *
       * @param {*} [data] The data to send
       * @param {Boolean} [mask] Indicates whether or not to mask `data`
       * @param {Function} [cb] Callback which is executed when the ping is sent
       * @public
       */
      ping(data, mask, cb) {
        if (this.readyState === _WebSocket.CONNECTING) {
          throw new Error("WebSocket is not open: readyState 0 (CONNECTING)");
        }
        if (typeof data === "function") {
          cb = data;
          data = mask = void 0;
        } else if (typeof mask === "function") {
          cb = mask;
          mask = void 0;
        }
        if (typeof data === "number") data = data.toString();
        if (this.readyState !== _WebSocket.OPEN) {
          sendAfterClose(this, data, cb);
          return;
        }
        if (mask === void 0) mask = !this._isServer;
        this._sender.ping(data || EMPTY_BUFFER, mask, cb);
      }
      /**
       * Send a pong.
       *
       * @param {*} [data] The data to send
       * @param {Boolean} [mask] Indicates whether or not to mask `data`
       * @param {Function} [cb] Callback which is executed when the pong is sent
       * @public
       */
      pong(data, mask, cb) {
        if (this.readyState === _WebSocket.CONNECTING) {
          throw new Error("WebSocket is not open: readyState 0 (CONNECTING)");
        }
        if (typeof data === "function") {
          cb = data;
          data = mask = void 0;
        } else if (typeof mask === "function") {
          cb = mask;
          mask = void 0;
        }
        if (typeof data === "number") data = data.toString();
        if (this.readyState !== _WebSocket.OPEN) {
          sendAfterClose(this, data, cb);
          return;
        }
        if (mask === void 0) mask = !this._isServer;
        this._sender.pong(data || EMPTY_BUFFER, mask, cb);
      }
      /**
       * Resume the socket.
       *
       * @public
       */
      resume() {
        if (this.readyState === _WebSocket.CONNECTING || this.readyState === _WebSocket.CLOSED) {
          return;
        }
        this._paused = false;
        if (!this._receiver._writableState.needDrain) this._socket.resume();
      }
      /**
       * Send a data message.
       *
       * @param {*} data The message to send
       * @param {Object} [options] Options object
       * @param {Boolean} [options.binary] Specifies whether `data` is binary or
       *     text
       * @param {Boolean} [options.compress] Specifies whether or not to compress
       *     `data`
       * @param {Boolean} [options.fin=true] Specifies whether the fragment is the
       *     last one
       * @param {Boolean} [options.mask] Specifies whether or not to mask `data`
       * @param {Function} [cb] Callback which is executed when data is written out
       * @public
       */
      send(data, options, cb) {
        if (this.readyState === _WebSocket.CONNECTING) {
          throw new Error("WebSocket is not open: readyState 0 (CONNECTING)");
        }
        if (typeof options === "function") {
          cb = options;
          options = {};
        }
        if (typeof data === "number") data = data.toString();
        if (this.readyState !== _WebSocket.OPEN) {
          sendAfterClose(this, data, cb);
          return;
        }
        const opts = {
          binary: typeof data !== "string",
          mask: !this._isServer,
          compress: true,
          fin: true,
          ...options
        };
        if (!this._extensions[PerMessageDeflate2.extensionName]) {
          opts.compress = false;
        }
        this._sender.send(data || EMPTY_BUFFER, opts, cb);
      }
      /**
       * Forcibly close the connection.
       *
       * @public
       */
      terminate() {
        if (this.readyState === _WebSocket.CLOSED) return;
        if (this.readyState === _WebSocket.CONNECTING) {
          const msg = "WebSocket was closed before the connection was established";
          abortHandshake(this, this._req, msg);
          return;
        }
        if (this._socket) {
          this._readyState = _WebSocket.CLOSING;
          this._socket.destroy();
        }
      }
    };
    Object.defineProperty(WebSocket2, "CONNECTING", {
      enumerable: true,
      value: readyStates.indexOf("CONNECTING")
    });
    Object.defineProperty(WebSocket2.prototype, "CONNECTING", {
      enumerable: true,
      value: readyStates.indexOf("CONNECTING")
    });
    Object.defineProperty(WebSocket2, "OPEN", {
      enumerable: true,
      value: readyStates.indexOf("OPEN")
    });
    Object.defineProperty(WebSocket2.prototype, "OPEN", {
      enumerable: true,
      value: readyStates.indexOf("OPEN")
    });
    Object.defineProperty(WebSocket2, "CLOSING", {
      enumerable: true,
      value: readyStates.indexOf("CLOSING")
    });
    Object.defineProperty(WebSocket2.prototype, "CLOSING", {
      enumerable: true,
      value: readyStates.indexOf("CLOSING")
    });
    Object.defineProperty(WebSocket2, "CLOSED", {
      enumerable: true,
      value: readyStates.indexOf("CLOSED")
    });
    Object.defineProperty(WebSocket2.prototype, "CLOSED", {
      enumerable: true,
      value: readyStates.indexOf("CLOSED")
    });
    [
      "binaryType",
      "bufferedAmount",
      "extensions",
      "isPaused",
      "protocol",
      "readyState",
      "url"
    ].forEach((property) => {
      Object.defineProperty(WebSocket2.prototype, property, { enumerable: true });
    });
    ["open", "error", "close", "message"].forEach((method) => {
      Object.defineProperty(WebSocket2.prototype, `on${method}`, {
        enumerable: true,
        get() {
          for (const listener of this.listeners(method)) {
            if (listener[kForOnEventAttribute]) return listener[kListener];
          }
          return null;
        },
        set(handler) {
          for (const listener of this.listeners(method)) {
            if (listener[kForOnEventAttribute]) {
              this.removeListener(method, listener);
              break;
            }
          }
          if (typeof handler !== "function") return;
          this.addEventListener(method, handler, {
            [kForOnEventAttribute]: true
          });
        }
      });
    });
    WebSocket2.prototype.addEventListener = addEventListener;
    WebSocket2.prototype.removeEventListener = removeEventListener;
    module.exports = WebSocket2;
    function initAsClient(websocket, address, protocols, options) {
      const opts = {
        allowSynchronousEvents: true,
        autoPong: true,
        closeTimeout: CLOSE_TIMEOUT,
        protocolVersion: protocolVersions[1],
        maxBufferedChunks: 256 * 1024,
        maxFragments: 16 * 1024,
        maxPayload: 100 * 1024 * 1024,
        maxPendingAutoPongs: 60,
        skipUTF8Validation: false,
        perMessageDeflate: true,
        followRedirects: false,
        maxRedirects: 10,
        ...options,
        socketPath: void 0,
        hostname: void 0,
        protocol: void 0,
        protocols: void 0,
        timeout: void 0,
        method: "GET",
        host: void 0,
        path: void 0,
        port: void 0
      };
      if (!protocolVersions.includes(opts.protocolVersion)) {
        throw new RangeError(
          `Unsupported protocol version: ${opts.protocolVersion} (supported versions: ${protocolVersions.join(", ")})`
        );
      }
      let parsedUrl;
      if (address instanceof URL2) {
        parsedUrl = address;
      } else {
        try {
          parsedUrl = new URL2(address);
        } catch {
          throw new SyntaxError(`Invalid URL: ${address}`);
        }
      }
      if (parsedUrl.protocol === "http:" || parsedUrl.protocol === "https:") {
        parsedUrl = new URL2(parsedUrl);
        parsedUrl.protocol = parsedUrl.protocol === "http:" ? "ws:" : "wss:";
      }
      websocket._url = parsedUrl.href;
      const isSecure = parsedUrl.protocol === "wss:";
      const isIpcUrl = parsedUrl.protocol === "ws+unix:";
      let invalidUrlMessage;
      if (parsedUrl.protocol !== "ws:" && !isSecure && !isIpcUrl) {
        invalidUrlMessage = `The URL's protocol must be one of "ws:", "wss:", "http:", "https:", or "ws+unix:"`;
      } else if (isIpcUrl && !parsedUrl.pathname) {
        invalidUrlMessage = "The URL's pathname is empty";
      } else if (parsedUrl.hash) {
        invalidUrlMessage = "The URL contains a fragment identifier";
      }
      if (invalidUrlMessage) {
        const err = new SyntaxError(invalidUrlMessage);
        if (websocket._redirects === 0) {
          throw err;
        } else {
          emitErrorAndClose(websocket, err);
          return;
        }
      }
      const defaultPort = isSecure ? 443 : 80;
      const key = randomBytes2(16).toString("base64");
      const request = isSecure ? https.request : http2.request;
      const protocolSet = /* @__PURE__ */ new Set();
      let perMessageDeflate;
      opts.createConnection = opts.createConnection || (isSecure ? tlsConnect : netConnect);
      opts.defaultPort = opts.defaultPort || defaultPort;
      opts.port = parsedUrl.port || defaultPort;
      opts.host = parsedUrl.hostname.startsWith("[") ? parsedUrl.hostname.slice(1, -1) : parsedUrl.hostname;
      opts.headers = {
        ...opts.headers,
        "Sec-WebSocket-Version": opts.protocolVersion,
        "Sec-WebSocket-Key": key,
        Connection: "Upgrade",
        Upgrade: "websocket"
      };
      opts.path = parsedUrl.pathname + parsedUrl.search;
      opts.timeout = opts.handshakeTimeout;
      if (opts.perMessageDeflate) {
        perMessageDeflate = new PerMessageDeflate2({
          ...opts.perMessageDeflate,
          isServer: false,
          maxPayload: opts.maxPayload
        });
        opts.headers["Sec-WebSocket-Extensions"] = format({
          [PerMessageDeflate2.extensionName]: perMessageDeflate.offer()
        });
      }
      if (protocols.length) {
        for (const protocol of protocols) {
          if (typeof protocol !== "string" || !subprotocolRegex.test(protocol) || protocolSet.has(protocol)) {
            throw new SyntaxError(
              "An invalid or duplicated subprotocol was specified"
            );
          }
          protocolSet.add(protocol);
        }
        opts.headers["Sec-WebSocket-Protocol"] = protocols.join(",");
      }
      if (opts.origin) {
        if (opts.protocolVersion < 13) {
          opts.headers["Sec-WebSocket-Origin"] = opts.origin;
        } else {
          opts.headers.Origin = opts.origin;
        }
      }
      if (parsedUrl.username || parsedUrl.password) {
        const username = querystring.unescape(parsedUrl.username);
        const password = querystring.unescape(parsedUrl.password);
        opts.auth = `${username}:${password}`;
      }
      if (isIpcUrl) {
        const i = opts.path.indexOf(":");
        if (i === -1) {
          opts.socketPath = opts.path;
          opts.path = "";
        } else {
          opts.socketPath = opts.path.slice(0, i);
          opts.path = opts.path.slice(i + 1);
        }
      }
      let req;
      if (opts.followRedirects) {
        if (websocket._redirects === 0) {
          websocket._originalIpc = isIpcUrl;
          websocket._originalSecure = isSecure;
          websocket._originalHostOrSocketPath = isIpcUrl ? opts.socketPath : parsedUrl.host;
          const headers = options && options.headers;
          options = { ...options, headers: {} };
          if (headers) {
            for (const [key2, value] of Object.entries(headers)) {
              options.headers[key2.toLowerCase()] = value;
            }
          }
        } else if (websocket.listenerCount("redirect") === 0) {
          const isSameHost = isIpcUrl ? websocket._originalIpc ? opts.socketPath === websocket._originalHostOrSocketPath : false : websocket._originalIpc ? false : parsedUrl.host === websocket._originalHostOrSocketPath;
          if (!isSameHost || websocket._originalSecure && !isSecure) {
            delete opts.headers.authorization;
            delete opts.headers.cookie;
            if (!isSameHost) delete opts.headers.host;
            opts.auth = void 0;
          }
        }
        if (opts.auth && !options.headers.authorization) {
          options.headers.authorization = "Basic " + Buffer.from(opts.auth).toString("base64");
        }
        try {
          req = websocket._req = request(opts);
        } catch (err) {
          if (websocket._redirects === 0) throw err;
          emitErrorAndClose(websocket, err);
          return;
        }
        if (websocket._redirects) {
          websocket.emit("redirect", websocket.url, req);
        }
      } else {
        req = websocket._req = request(opts);
      }
      if (opts.timeout) {
        req.on("timeout", () => {
          abortHandshake(websocket, req, "Opening handshake has timed out");
        });
      }
      req.on("error", (err) => {
        if (req === null || req[kAborted]) return;
        req = websocket._req = null;
        emitErrorAndClose(websocket, err);
      });
      req.on("information", (info) => {
        if (req[kAborted]) return;
        abortHandshake(
          websocket,
          req,
          `Unexpected server response: ${info.statusCode}`
        );
      });
      req.on("response", (res) => {
        if (req[kAborted]) return;
        const location = res.headers.location;
        const statusCode = res.statusCode;
        if (location && opts.followRedirects && statusCode >= 300 && statusCode < 400) {
          if (++websocket._redirects > opts.maxRedirects) {
            abortHandshake(websocket, req, "Maximum redirects exceeded");
            return;
          }
          req.abort();
          let addr;
          try {
            addr = new URL2(location, address);
          } catch (e) {
            const err = new SyntaxError(`Invalid URL: ${location}`);
            emitErrorAndClose(websocket, err);
            return;
          }
          initAsClient(websocket, addr, protocols, options);
        } else if (!websocket.emit("unexpected-response", req, res)) {
          abortHandshake(
            websocket,
            req,
            `Unexpected server response: ${res.statusCode}`
          );
        }
      });
      req.on("upgrade", (res, socket, head) => {
        if (req[kAborted]) return;
        websocket.emit("upgrade", res);
        if (websocket.readyState !== WebSocket2.CONNECTING) return;
        req = websocket._req = null;
        const upgrade = res.headers.upgrade;
        if (upgrade === void 0 || upgrade.toLowerCase() !== "websocket") {
          abortHandshake(websocket, socket, "Invalid Upgrade header");
          return;
        }
        const digest = createHash2("sha1").update(key + GUID).digest("base64");
        if (res.headers["sec-websocket-accept"] !== digest) {
          abortHandshake(websocket, socket, "Invalid Sec-WebSocket-Accept header");
          return;
        }
        const serverProt = res.headers["sec-websocket-protocol"];
        let protError;
        if (serverProt !== void 0) {
          if (!protocolSet.size) {
            protError = "Server sent a subprotocol but none was requested";
          } else if (!protocolSet.has(serverProt)) {
            protError = "Server sent an invalid subprotocol";
          }
        } else if (protocolSet.size) {
          protError = "Server sent no subprotocol";
        }
        if (protError) {
          abortHandshake(websocket, socket, protError);
          return;
        }
        if (serverProt) websocket._protocol = serverProt;
        const secWebSocketExtensions = res.headers["sec-websocket-extensions"];
        if (secWebSocketExtensions !== void 0) {
          if (!perMessageDeflate) {
            const message = "Server sent a Sec-WebSocket-Extensions header but no extension was requested";
            abortHandshake(websocket, socket, message);
            return;
          }
          let extensions;
          try {
            extensions = parse(secWebSocketExtensions);
          } catch (err) {
            const message = "Invalid Sec-WebSocket-Extensions header";
            abortHandshake(websocket, socket, message);
            return;
          }
          const extensionNames = Object.keys(extensions);
          if (extensionNames.length !== 1 || extensionNames[0] !== PerMessageDeflate2.extensionName) {
            const message = "Server indicated an extension that was not requested";
            abortHandshake(websocket, socket, message);
            return;
          }
          try {
            perMessageDeflate.accept(extensions[PerMessageDeflate2.extensionName]);
          } catch (err) {
            const message = "Invalid Sec-WebSocket-Extensions header";
            abortHandshake(websocket, socket, message);
            return;
          }
          websocket._extensions[PerMessageDeflate2.extensionName] = perMessageDeflate;
        }
        websocket.setSocket(socket, head, {
          allowSynchronousEvents: opts.allowSynchronousEvents,
          generateMask: opts.generateMask,
          maxBufferedChunks: opts.maxBufferedChunks,
          maxFragments: opts.maxFragments,
          maxPayload: opts.maxPayload,
          skipUTF8Validation: opts.skipUTF8Validation
        });
      });
      if (opts.finishRequest) {
        opts.finishRequest(req, websocket);
      } else {
        req.end();
      }
      return opts;
    }
    function emitErrorAndClose(websocket, err) {
      websocket._readyState = WebSocket2.CLOSING;
      websocket._errorEmitted = true;
      websocket.emit("error", err);
      websocket.emitClose();
    }
    function netConnect(options) {
      options.path = options.socketPath;
      return net.connect(options);
    }
    function tlsConnect(options) {
      options.path = void 0;
      if (!options.servername && options.servername !== "") {
        options.servername = net.isIP(options.host) ? "" : options.host;
      }
      return tls.connect(options);
    }
    function abortHandshake(websocket, stream, message) {
      websocket._readyState = WebSocket2.CLOSING;
      const err = new Error(message);
      Error.captureStackTrace(err, abortHandshake);
      if (stream.setHeader) {
        stream[kAborted] = true;
        stream.abort();
        if (stream.socket && !stream.socket.destroyed) {
          stream.socket.destroy();
        }
        process.nextTick(emitErrorAndClose, websocket, err);
      } else {
        stream.destroy(err);
        stream.once("error", websocket.emit.bind(websocket, "error"));
        stream.once("close", websocket.emitClose.bind(websocket));
      }
    }
    function sendAfterClose(websocket, data, cb) {
      if (data) {
        const length = isBlob(data) ? data.size : toBuffer(data).length;
        if (websocket._socket) websocket._sender._bufferedBytes += length;
        else websocket._bufferedAmount += length;
      }
      if (cb) {
        const err = new Error(
          `WebSocket is not open: readyState ${websocket.readyState} (${readyStates[websocket.readyState]})`
        );
        process.nextTick(cb, err);
      }
    }
    function receiverOnConclude(code, reason) {
      const websocket = this[kWebSocket];
      websocket._closeFrameReceived = true;
      websocket._closeCode = code;
      if (reason.length === 0) {
        websocket._closeMessage = EMPTY_BUFFER;
      } else {
        websocket._closeMessage = Buffer.allocUnsafeSlow(reason.length);
        websocket._closeMessage.set(reason);
      }
      if (websocket._socket[kWebSocket] === void 0) return;
      websocket._socket.removeListener("data", socketOnData);
      process.nextTick(resume, websocket._socket);
      if (code === 1005) websocket.close();
      else websocket.close(code, reason);
    }
    function receiverOnDrain() {
      const websocket = this[kWebSocket];
      if (!websocket.isPaused) websocket._socket.resume();
    }
    function receiverOnError(err) {
      const websocket = this[kWebSocket];
      if (websocket._socket[kWebSocket] !== void 0) {
        websocket._socket.removeListener("data", socketOnData);
        process.nextTick(resume, websocket._socket);
        websocket.close(err[kStatusCode]);
      }
      if (!websocket._errorEmitted) {
        websocket._errorEmitted = true;
        websocket.emit("error", err);
      }
    }
    function receiverOnFinish() {
      this[kWebSocket].emitClose();
    }
    function receiverOnMessage(data, isBinary) {
      this[kWebSocket].emit("message", data, isBinary);
    }
    function receiverOnPing(data) {
      const websocket = this[kWebSocket];
      if (websocket._autoPong && websocket.readyState === WebSocket2.OPEN) {
        if (websocket._maxPendingAutoPongs > 0 && websocket._pendingAutoPongs >= websocket._maxPendingAutoPongs) {
          websocket.terminate();
        } else {
          websocket._pendingAutoPongs++;
          websocket.pong(data, !this._isServer, websocket._autoPongComplete);
        }
      }
      websocket.emit("ping", data);
    }
    function autoPongComplete(websocket) {
      websocket._pendingAutoPongs--;
    }
    function receiverOnPong(data) {
      this[kWebSocket].emit("pong", data);
    }
    function resume(stream) {
      stream.resume();
    }
    function senderOnError(err) {
      const websocket = this[kWebSocket];
      if (websocket.readyState === WebSocket2.CLOSED) return;
      if (websocket.readyState === WebSocket2.OPEN) {
        websocket._readyState = WebSocket2.CLOSING;
        setCloseTimer(websocket);
      }
      this._socket.end();
      if (!websocket._errorEmitted) {
        websocket._errorEmitted = true;
        websocket.emit("error", err);
      }
    }
    function setCloseTimer(websocket) {
      websocket._closeTimer = setTimeout(
        websocket._socket.destroy.bind(websocket._socket),
        websocket._closeTimeout
      );
    }
    function socketOnClose() {
      const websocket = this[kWebSocket];
      this.removeListener("close", socketOnClose);
      this.removeListener("data", socketOnData);
      this.removeListener("end", socketOnEnd);
      websocket._readyState = WebSocket2.CLOSING;
      if (!this._readableState.endEmitted && !websocket._closeFrameReceived && !websocket._receiver._writableState.errorEmitted && this._readableState.length !== 0) {
        const chunk2 = this.read(this._readableState.length);
        websocket._receiver.write(chunk2);
      }
      websocket._receiver.end();
      this[kWebSocket] = void 0;
      clearTimeout(websocket._closeTimer);
      if (websocket._receiver._writableState.finished || websocket._receiver._writableState.errorEmitted) {
        websocket.emitClose();
      } else {
        websocket._receiver.on("error", receiverOnFinish);
        websocket._receiver.on("finish", receiverOnFinish);
      }
    }
    function socketOnData(chunk2) {
      if (!this[kWebSocket]._receiver.write(chunk2)) {
        this.pause();
      }
    }
    function socketOnEnd() {
      const websocket = this[kWebSocket];
      websocket._readyState = WebSocket2.CLOSING;
      websocket._receiver.end();
      this.end();
    }
    function socketOnError() {
      const websocket = this[kWebSocket];
      this.removeListener("error", socketOnError);
      this.on("error", NOOP);
      if (websocket) {
        websocket._readyState = WebSocket2.CLOSING;
        this.destroy();
      }
    }
  }
});

// node_modules/ws/lib/stream.js
var require_stream = __commonJS({
  "node_modules/ws/lib/stream.js"(exports, module) {
    "use strict";
    var WebSocket2 = require_websocket();
    var { Duplex } = __require("stream");
    function emitClose(stream) {
      stream.emit("close");
    }
    function duplexOnEnd() {
      if (!this.destroyed && this._writableState.finished) {
        this.destroy();
      }
    }
    function duplexOnError(err) {
      this.removeListener("error", duplexOnError);
      this.destroy();
      if (this.listenerCount("error") === 0) {
        this.emit("error", err);
      }
    }
    function createWebSocketStream2(ws, options) {
      let terminateOnDestroy = true;
      const duplex = new Duplex({
        ...options,
        autoDestroy: false,
        emitClose: false,
        objectMode: false,
        writableObjectMode: false
      });
      ws.on("message", function message(msg, isBinary) {
        const data = !isBinary && duplex._readableState.objectMode ? msg.toString() : msg;
        if (!duplex.push(data)) ws.pause();
      });
      ws.once("error", function error(err) {
        if (duplex.destroyed) return;
        terminateOnDestroy = false;
        duplex.destroy(err);
      });
      ws.once("close", function close() {
        if (duplex.destroyed) return;
        duplex.push(null);
      });
      duplex._destroy = function(err, callback) {
        if (ws.readyState === ws.CLOSED) {
          callback(err);
          process.nextTick(emitClose, duplex);
          return;
        }
        let called = false;
        ws.once("error", function error(err2) {
          called = true;
          callback(err2);
        });
        ws.once("close", function close() {
          if (!called) callback(err);
          process.nextTick(emitClose, duplex);
        });
        if (terminateOnDestroy) ws.terminate();
      };
      duplex._final = function(callback) {
        if (ws.readyState === ws.CONNECTING) {
          ws.once("open", function open() {
            duplex._final(callback);
          });
          return;
        }
        if (ws._socket === null) return;
        if (ws._socket._writableState.finished) {
          callback();
          if (duplex._readableState.endEmitted) duplex.destroy();
        } else {
          ws._socket.once("finish", function finish() {
            callback();
          });
          ws.close();
        }
      };
      duplex._read = function() {
        if (ws.isPaused) ws.resume();
      };
      duplex._write = function(chunk2, encoding, callback) {
        if (ws.readyState === ws.CONNECTING) {
          ws.once("open", function open() {
            duplex._write(chunk2, encoding, callback);
          });
          return;
        }
        ws.send(chunk2, callback);
      };
      duplex.on("end", duplexOnEnd);
      duplex.on("error", duplexOnError);
      return duplex;
    }
    module.exports = createWebSocketStream2;
  }
});

// node_modules/ws/lib/subprotocol.js
var require_subprotocol = __commonJS({
  "node_modules/ws/lib/subprotocol.js"(exports, module) {
    "use strict";
    var { tokenChars } = require_validation();
    function parse(header) {
      const protocols = /* @__PURE__ */ new Set();
      let start = -1;
      let end = -1;
      let i = 0;
      for (i; i < header.length; i++) {
        const code = header.charCodeAt(i);
        if (end === -1 && tokenChars[code] === 1) {
          if (start === -1) start = i;
        } else if (i !== 0 && (code === 32 || code === 9)) {
          if (end === -1 && start !== -1) end = i;
        } else if (code === 44) {
          if (start === -1) {
            throw new SyntaxError(`Unexpected character at index ${i}`);
          }
          if (end === -1) end = i;
          const protocol2 = header.slice(start, end);
          if (protocols.has(protocol2)) {
            throw new SyntaxError(`The "${protocol2}" subprotocol is duplicated`);
          }
          protocols.add(protocol2);
          start = end = -1;
        } else {
          throw new SyntaxError(`Unexpected character at index ${i}`);
        }
      }
      if (start === -1 || end !== -1) {
        throw new SyntaxError("Unexpected end of input");
      }
      const protocol = header.slice(start, i);
      if (protocols.has(protocol)) {
        throw new SyntaxError(`The "${protocol}" subprotocol is duplicated`);
      }
      protocols.add(protocol);
      return protocols;
    }
    module.exports = { parse };
  }
});

// node_modules/ws/lib/websocket-server.js
var require_websocket_server = __commonJS({
  "node_modules/ws/lib/websocket-server.js"(exports, module) {
    "use strict";
    var EventEmitter = __require("events");
    var http2 = __require("http");
    var { Duplex } = __require("stream");
    var { createHash: createHash2 } = __require("crypto");
    var extension2 = require_extension();
    var PerMessageDeflate2 = require_permessage_deflate();
    var subprotocol2 = require_subprotocol();
    var WebSocket2 = require_websocket();
    var { CLOSE_TIMEOUT, GUID, kWebSocket } = require_constants();
    var keyRegex = /^[+/0-9A-Za-z]{22}==$/;
    var RUNNING = 0;
    var CLOSING = 1;
    var CLOSED = 2;
    var WebSocketServer2 = class extends EventEmitter {
      /**
       * Create a `WebSocketServer` instance.
       *
       * @param {Object} options Configuration options
       * @param {Boolean} [options.allowSynchronousEvents=true] Specifies whether
       *     any of the `'message'`, `'ping'`, and `'pong'` events can be emitted
       *     multiple times in the same tick
       * @param {Boolean} [options.autoPong=true] Specifies whether or not to
       *     automatically send a pong in response to a ping
       * @param {Number} [options.backlog=511] The maximum length of the queue of
       *     pending connections
       * @param {Boolean} [options.clientTracking=true] Specifies whether or not to
       *     track clients
       * @param {Number} [options.closeTimeout=30000] Duration in milliseconds to
       *     wait for the closing handshake to finish after `websocket.close()` is
       *     called
       * @param {Function} [options.handleProtocols] A hook to handle protocols
       * @param {String} [options.host] The hostname where to bind the server
       * @param {Number} [options.maxBufferedChunks=262144] The maximum number of
       *     buffered data chunks
       * @param {Number} [options.maxFragments=16384] The maximum number of message
       *     fragments
       * @param {Number} [options.maxPayload=104857600] The maximum allowed message
       *     size
       * @param {Number} [options.maxPendingAutoPongs=60] The maximum number of
       *     pending automatic pongs
       * @param {Boolean} [options.noServer=false] Enable no server mode
       * @param {String} [options.path] Accept only connections matching this path
       * @param {(Boolean|Object)} [options.perMessageDeflate=false] Enable/disable
       *     permessage-deflate
       * @param {Number} [options.port] The port where to bind the server
       * @param {(http.Server|https.Server)} [options.server] A pre-created HTTP/S
       *     server to use
       * @param {Boolean} [options.skipUTF8Validation=false] Specifies whether or
       *     not to skip UTF-8 validation for text and close messages
       * @param {Function} [options.verifyClient] A hook to reject connections
       * @param {Function} [options.WebSocket=WebSocket] Specifies the `WebSocket`
       *     class to use. It must be the `WebSocket` class or class that extends it
       * @param {Function} [callback] A listener for the `listening` event
       */
      constructor(options, callback) {
        super();
        options = {
          allowSynchronousEvents: true,
          autoPong: true,
          maxBufferedChunks: 256 * 1024,
          maxFragments: 16 * 1024,
          maxPayload: 100 * 1024 * 1024,
          maxPendingAutoPongs: 60,
          skipUTF8Validation: false,
          perMessageDeflate: false,
          handleProtocols: null,
          clientTracking: true,
          closeTimeout: CLOSE_TIMEOUT,
          verifyClient: null,
          noServer: false,
          backlog: null,
          // use default (511 as implemented in net.js)
          server: null,
          host: null,
          path: null,
          port: null,
          WebSocket: WebSocket2,
          ...options
        };
        if (options.port == null && !options.server && !options.noServer || options.port != null && (options.server || options.noServer) || options.server && options.noServer) {
          throw new TypeError(
            'One and only one of the "port", "server", or "noServer" options must be specified'
          );
        }
        if (options.port != null) {
          this._server = http2.createServer((req, res) => {
            const body = http2.STATUS_CODES[426];
            res.writeHead(426, {
              Connection: "Upgrade",
              "Content-Length": body.length,
              "Content-Type": "text/plain",
              Upgrade: "websocket"
            });
            res.end(body);
          });
          this._server.listen(
            options.port,
            options.host,
            options.backlog,
            callback
          );
        } else if (options.server) {
          this._server = options.server;
        }
        if (this._server) {
          const emitConnection = this.emit.bind(this, "connection");
          this._removeListeners = addListeners(this._server, {
            listening: this.emit.bind(this, "listening"),
            error: this.emit.bind(this, "error"),
            upgrade: (req, socket, head) => {
              this.handleUpgrade(req, socket, head, emitConnection);
            }
          });
        }
        if (options.perMessageDeflate === true) options.perMessageDeflate = {};
        if (options.clientTracking) {
          this.clients = /* @__PURE__ */ new Set();
          this._shouldEmitClose = false;
        }
        this.options = options;
        this._state = RUNNING;
      }
      /**
       * Returns the bound address, the address family name, and port of the server
       * as reported by the operating system if listening on an IP socket.
       * If the server is listening on a pipe or UNIX domain socket, the name is
       * returned as a string.
       *
       * @return {(Object|String|null)} The address of the server
       * @public
       */
      address() {
        if (this.options.noServer) {
          throw new Error('The server is operating in "noServer" mode');
        }
        if (!this._server) return null;
        return this._server.address();
      }
      /**
       * Stop the server from accepting new connections and emit the `'close'` event
       * when all existing connections are closed.
       *
       * @param {Function} [cb] A one-time listener for the `'close'` event
       * @public
       */
      close(cb) {
        if (this._state === CLOSED) {
          if (cb) {
            this.once("close", () => {
              cb(new Error("The server is not running"));
            });
          }
          process.nextTick(emitClose, this);
          return;
        }
        if (cb) this.once("close", cb);
        if (this._state === CLOSING) return;
        this._state = CLOSING;
        if (this.options.noServer || this.options.server) {
          if (this._server) {
            this._removeListeners();
            this._removeListeners = this._server = null;
          }
          if (this.clients) {
            if (!this.clients.size) {
              process.nextTick(emitClose, this);
            } else {
              this._shouldEmitClose = true;
            }
          } else {
            process.nextTick(emitClose, this);
          }
        } else {
          const server = this._server;
          this._removeListeners();
          this._removeListeners = this._server = null;
          server.close(() => {
            emitClose(this);
          });
        }
      }
      /**
       * See if a given request should be handled by this server instance.
       *
       * @param {http.IncomingMessage} req Request object to inspect
       * @return {Boolean} `true` if the request is valid, else `false`
       * @public
       */
      shouldHandle(req) {
        if (this.options.path) {
          const index = req.url.indexOf("?");
          const pathname = index !== -1 ? req.url.slice(0, index) : req.url;
          if (pathname !== this.options.path) return false;
        }
        return true;
      }
      /**
       * Handle a HTTP Upgrade request.
       *
       * @param {http.IncomingMessage} req The request object
       * @param {Duplex} socket The network socket between the server and client
       * @param {Buffer} head The first packet of the upgraded stream
       * @param {Function} cb Callback
       * @public
       */
      handleUpgrade(req, socket, head, cb) {
        socket.on("error", socketOnError);
        const key = req.headers["sec-websocket-key"];
        const upgrade = req.headers.upgrade;
        const version = req.headers["sec-websocket-version"];
        if (req.method !== "GET") {
          const message = "Invalid HTTP method";
          abortHandshakeOrEmitwsClientError(this, req, socket, 405, message, {
            Allow: "GET"
          });
          return;
        }
        if (upgrade === void 0 || upgrade.toLowerCase() !== "websocket") {
          const message = "Invalid Upgrade header";
          abortHandshakeOrEmitwsClientError(this, req, socket, 400, message);
          return;
        }
        if (key === void 0 || !keyRegex.test(key)) {
          const message = "Missing or invalid Sec-WebSocket-Key header";
          abortHandshakeOrEmitwsClientError(this, req, socket, 400, message);
          return;
        }
        if (version !== "13" && version !== "8") {
          const message = "Missing or invalid Sec-WebSocket-Version header";
          abortHandshakeOrEmitwsClientError(this, req, socket, 400, message, {
            "Sec-WebSocket-Version": "13, 8"
          });
          return;
        }
        if (!this.shouldHandle(req)) {
          abortHandshake(socket, 400);
          return;
        }
        const secWebSocketProtocol = req.headers["sec-websocket-protocol"];
        let protocols = /* @__PURE__ */ new Set();
        if (secWebSocketProtocol !== void 0) {
          try {
            protocols = subprotocol2.parse(secWebSocketProtocol);
          } catch (err) {
            const message = "Invalid Sec-WebSocket-Protocol header";
            abortHandshakeOrEmitwsClientError(this, req, socket, 400, message);
            return;
          }
        }
        const secWebSocketExtensions = req.headers["sec-websocket-extensions"];
        const extensions = {};
        if (this.options.perMessageDeflate && secWebSocketExtensions !== void 0) {
          const perMessageDeflate = new PerMessageDeflate2({
            ...this.options.perMessageDeflate,
            isServer: true,
            maxPayload: this.options.maxPayload
          });
          try {
            const offers = extension2.parse(secWebSocketExtensions);
            if (offers[PerMessageDeflate2.extensionName]) {
              perMessageDeflate.accept(offers[PerMessageDeflate2.extensionName]);
              extensions[PerMessageDeflate2.extensionName] = perMessageDeflate;
            }
          } catch (err) {
            const message = "Invalid or unacceptable Sec-WebSocket-Extensions header";
            abortHandshakeOrEmitwsClientError(this, req, socket, 400, message);
            return;
          }
        }
        if (this.options.verifyClient) {
          const info = {
            origin: req.headers[`${version === "8" ? "sec-websocket-origin" : "origin"}`],
            secure: !!(req.socket.authorized || req.socket.encrypted),
            req
          };
          if (this.options.verifyClient.length === 2) {
            this.options.verifyClient(info, (verified, code, message, headers) => {
              if (!verified) {
                return abortHandshake(socket, code || 401, message, headers);
              }
              this.completeUpgrade(
                extensions,
                key,
                protocols,
                req,
                socket,
                head,
                cb
              );
            });
            return;
          }
          if (!this.options.verifyClient(info)) return abortHandshake(socket, 401);
        }
        this.completeUpgrade(extensions, key, protocols, req, socket, head, cb);
      }
      /**
       * Upgrade the connection to WebSocket.
       *
       * @param {Object} extensions The accepted extensions
       * @param {String} key The value of the `Sec-WebSocket-Key` header
       * @param {Set} protocols The subprotocols
       * @param {http.IncomingMessage} req The request object
       * @param {Duplex} socket The network socket between the server and client
       * @param {Buffer} head The first packet of the upgraded stream
       * @param {Function} cb Callback
       * @throws {Error} If called more than once with the same socket
       * @private
       */
      completeUpgrade(extensions, key, protocols, req, socket, head, cb) {
        if (!socket.readable || !socket.writable) return socket.destroy();
        if (socket[kWebSocket]) {
          throw new Error(
            "server.handleUpgrade() was called more than once with the same socket, possibly due to a misconfiguration"
          );
        }
        if (this._state > RUNNING) return abortHandshake(socket, 503);
        const digest = createHash2("sha1").update(key + GUID).digest("base64");
        const headers = [
          "HTTP/1.1 101 Switching Protocols",
          "Upgrade: websocket",
          "Connection: Upgrade",
          `Sec-WebSocket-Accept: ${digest}`
        ];
        const ws = new this.options.WebSocket(null, void 0, this.options);
        if (protocols.size) {
          const protocol = this.options.handleProtocols ? this.options.handleProtocols(protocols, req) : protocols.values().next().value;
          if (protocol) {
            headers.push(`Sec-WebSocket-Protocol: ${protocol}`);
            ws._protocol = protocol;
          }
        }
        if (extensions[PerMessageDeflate2.extensionName]) {
          const params = extensions[PerMessageDeflate2.extensionName].params;
          const value = extension2.format({
            [PerMessageDeflate2.extensionName]: [params]
          });
          headers.push(`Sec-WebSocket-Extensions: ${value}`);
          ws._extensions = extensions;
        }
        this.emit("headers", headers, req);
        socket.write(headers.concat("\r\n").join("\r\n"));
        socket.removeListener("error", socketOnError);
        ws.setSocket(socket, head, {
          allowSynchronousEvents: this.options.allowSynchronousEvents,
          maxBufferedChunks: this.options.maxBufferedChunks,
          maxFragments: this.options.maxFragments,
          maxPayload: this.options.maxPayload,
          skipUTF8Validation: this.options.skipUTF8Validation
        });
        if (this.clients) {
          this.clients.add(ws);
          ws.on("close", () => {
            this.clients.delete(ws);
            if (this._shouldEmitClose && !this.clients.size) {
              process.nextTick(emitClose, this);
            }
          });
        }
        cb(ws, req);
      }
    };
    module.exports = WebSocketServer2;
    function addListeners(server, map) {
      for (const event of Object.keys(map)) server.on(event, map[event]);
      return function removeListeners() {
        for (const event of Object.keys(map)) {
          server.removeListener(event, map[event]);
        }
      };
    }
    function emitClose(server) {
      server._state = CLOSED;
      server.emit("close");
    }
    function socketOnError() {
      this.destroy();
    }
    function abortHandshake(socket, code, message, headers) {
      message = message || http2.STATUS_CODES[code];
      headers = {
        Connection: "close",
        "Content-Type": "text/html",
        "Content-Length": Buffer.byteLength(message),
        ...headers
      };
      socket.once("finish", socket.destroy);
      socket.end(
        `HTTP/1.1 ${code} ${http2.STATUS_CODES[code]}\r
` + Object.keys(headers).map((h) => `${h}: ${headers[h]}`).join("\r\n") + "\r\n\r\n" + message
      );
    }
    function abortHandshakeOrEmitwsClientError(server, req, socket, code, message, headers) {
      if (server.listenerCount("wsClientError")) {
        const err = new Error(message);
        Error.captureStackTrace(err, abortHandshakeOrEmitwsClientError);
        server.emit("wsClientError", err, socket, req);
      } else {
        abortHandshake(socket, code, message, headers);
      }
    }
  }
});

// src/nav/donnees/nuit.js
var nuit_exports = {};
__export(nuit_exports, {
  default: () => nuit_default
});
var nuit_default;
var init_nuit = __esm({
  "src/nav/donnees/nuit.js"() {
    nuit_default = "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DgcDBw65AwIHBwACB7kDAAAEBweyAwcBsgMDB7IDBwACBwcBuQMAAwerAxUBBwIHsgMBsgMCBwcCB7kDAAMHsgMHAgeyAwGzAwHBAwEHAQcBxwMBBwHOAwHVAwHcAwPOAw4HAwcHzgMD1QMHBwIHBwEOBAfHAwcHAtUDBwEHAQcBzgMBBwLAAwcBCAEIAbkDAQcBBwGyAwHHAwEHAgfHAwEHAQcCBwcAAwfAAwcCDgcEDgcHxwMDBw4HAwfjAw4CB+oDAQcBBwEVAgfVAwIHxwMBBwIOvwcFBwcHuQMOAwfHAw4CB84DAc4DAs4DBwHHAwMHBwcCB84DAQcAAgcHAccDAQcAAweyAwcAAge5AwEHAAG5AwEHAbIDAgfAAwIHuQMCwAMOAQcB3AMCB9UDBAcHxwMHAwcHwAMFDrkDBw4HAgcHBAfcAxUHAwfxAw4EB+oDDhUFB/EDDgccBIYEDg4HBgeUBAcHBwcEogQHBw4BtwQBtwQCBw4BBwGpBAEHAAIHjQQEDgcHhgQBBwQHBw74AwMHCf8DAg4OAQ4AAgeGBAIHBwIO8QMDDvgDBwGGBAMH8QMHAgcHAQcDDgfxAwEHAQcC6gMHAvgDBwMHB/8DAgf/AwABBwEHAZQEAgeNBAABjQQClAQOAwcOjQQEBweNBBUCB6IEAAIHsAQAAQcBsAQBBwGpBAEHAQcEDgcHlAQBBwEHAQcBlAQBsAQCB7AEBAeUBAcHBAcHlAQOApsEBwEOAqIEBwEVAakEAhWiBAMHDg4CDg4BDgIOBwGiBAIHDgEOAg6GBAMOBwcBlAQCBwcBBwEHAwcHBwIHBwHNBwEHAuoDBwEHAQcB6gMBBwIHBwEVAfEDAQ4B4wMCBw4BDgQO3AMHDgEOAwfcAw4ABAcH3AMHAAEHAQcC1QMOAQcBBwHjAwEIAQcCB9UDAAHqAwIHDgHjAwEHAeMDAwfcAwcAAgfVAwEHAAMHB8ADAQcBBwABwAMCB7kDAQcBxwMCB8ADAccDAdUDAwcHBwIHxgcEBwfHA/EDAwfHAwcFBwe5AwcHAgcHAweyAwcBwAMBBwIHxwMBwAMBBwEHAQcAAwfAAwcAAdUDAgcHAAHVAwIHBwEHAfcHAc4DAc4DBQcHzgMOFQH4AwMO4wMOAQ4B8QMBBwEHAQcAAdwDAAQH6gMHBwIH4wMEDgfOAw4CBwcCB9wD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BwUHB/QFDgcBBwEHAQcBBwEHAQcBrAYDpQYOBwEHBQcHBw6CBgUODokGBw4BBwEOAQ4BswYBBwIHKgEVAwqQBhwBBwEOAoIGIwGlBgEHBQcHBw6lBgEHBQcHB6UGDgIHBwQHpQYODgIHugYFBwesBgcHAwcHBwYHB54GBwcHAwcHBwUHB54GBw4EBwcHBwcHBweJBgcODgUHDgcHHAQHBwelBgUHB5AGDgcEBwcHHAIOlwYDFQcHBAcODqUGBBWQBg4OAgcOAw4HpQYGBweQBg4HDgMHBwcFBweQBgcVAwcHBwYHB4kGDgcVBwcHggYVBw4VAgcHBgcHB5cGBw4CBwcHB5cGBw4HBxUDDqwGFQEHAQcCBwcEB6wGHBUBBwHBBgO6BhUHAQcEBwfPBg4BBwAB1gYDB+sGDgEHAg4HBQcV3QYHBwQHDvkGBwQHBwcOAg4HBQcHB8EGIwIHBwEVAwcO1gYCBwcBHAMHzwYcAgfkBgIHBwEHAQcCB9YGAwfPBgcBBwABBwIHCAEOAg4HAxWnBgkCBxUBFQEHAg6XBgIHBwMIB4kGAQcBBwEHAQcFBw77BRAJAwcHBwIHBwMHBwcCBxUCBw4CBwcFBwelBhAQAgkHAQcCB8gGAeQGAgfWBgHyBgIH8gYFBwcHB+QGBQ4H3QYOBwIHBwIHDgIHBwQHHM8GBwEOAgcLARUDHAcjBA7IBg4OAwcOFQTWBg4OHAIHFQEVARUFFQ6lBg4cAQ4BDgQOzwYHPwMOBwcGDg6zBgcOBwMHBw4EBwcOwQYEBwcHwQYDBwfBBgIHBwEHAQcBDgKcBxUBFQEVAQcBFQQHnAcjBwMHBwcCBwcDBwcHAwcHBwEHAgcOBA4HBwcD2wcVBwMHBw4DBw4HBAcHB/cHAg4HAgcOBQcHB9QHDgcHBwcOvwcODgMHBwcGBwcHzQcODgIHDgUHBwfNBxwGDsYHBw4OBwIHBwQH1AcOFQUHBwfNBxUEDgfbBwcBDgMHB/4HAwf+Bw4B/gcBBwEHAYUIAgcHAYUIAQoDBweFCAIHkwgBBwEHAgcHAwcHtggCBwcFBw4HmggVBAcHB68IAQcBDgMOoQgHAQcCBwcDBweTCAMHB4wIAAAFB4wIBwcHAAIHkwgAAQcCB78IAQcDB68IFwEOAwcOsQgBBwEHAAIOvQgBMQEHAQgBBwEPAR0BDwIQCQEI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BwcBBwEHAYkGAAIH8wIDB/oCDgIHgQMBBwGBAwEHAgeWAwQHCAiQAwMHCJADAgeQAwGPAwEHAQcBBwAAAgjzAgMHDo8DAgcQAAESARIBEgEZAgcHAYEDAQcBBwEHAAIH5QIB7AICBwcFBwfmAgfYAgQH3gIHBwMHBwcCB9cCBAcOB8kCBQcHBwe7AgMHDg4GBwcHDrQCBwQOuwIHBwEHBQcHB60CFQIHFQYHBwcHmAIVBwcHB60CDgeBAwYHDqYCDgcOBQcHB8IC5QIBBwUHB6AFDgcCwgIHBLsCDgfzAgIHlgMBBwIHnQMAAQcAAAQHCLkDDgMPCA8DDgm5AwIOBwIJBwEIAAMHB7IDBAeyA5ECDgG5AwEHAQkBCwIKBwE4AgoPARYBFQIOBwEOAAAAAewCAwflAgcDBwfXAgIH1wIC7AIHAwcHBwQHBwcOAwcO7AIDBwcHAwcHBwUHBwe7Ag4BBwMOwgIjBMkCBw4OAwfeAg4HBw7JAg4HB84DAwcH3gIDBwfXAgUHBwfJAg4FBwcHwgIOAwcH0AIEB9ACBwcBBwEHAQcB1wIBBwACB9ACAAQIBwfKAgMOwgIHAAHKAgEIAQgBCAEIAQgBDgYOB4oCBwgIAggOAwcHDgcOBwf1AQcHBwEHAQcEB4MCBwcF/AEHBw6yAwGRAgMHigIWBJECDg4HBK0CFRUcAeoDAgcHAgfqAwPjAw4HAwcH4wMCB9wDAwcOBwQOBwcHAgcOAg4HBAcHzgMVAQcEzgMHDgcCDtwDBQcHzgMHDgIH1QMDBwfHAwMHuAcHAQcB3AMBBwIIzgMCB8cDAgfAAwABBwG5AwIHsgMABQcHqwMH+AMFBwekAwcOAwcHpAMDB6sDBwMHB6sDBAcHwAMOAwcOsgMDB7kDDgMHCLkDBQe5Aw4OHAQVsgMOHAYHBwfOAwcVAg4HARUDBxXOAwEOAwcHBwIH4wMDDgfOAwE4AwcJ3AMBFQIOCQIqBwEJAgkHAg/JAwMHDgcDBwcHAhUOAwcHtAMBEAMOBw4BDwIVBwQJCAcHARUBBwEHAAIHlgMBBwGWAwUHBwedAwcEBwedAw4CB6sDAaQDAgcHBAcOlgMOBAcOB50DAwcHuQMFB48DBwccAgeWAwHHAwIHuQMEBwerAwcDsgMHBwHHAwLcAwcAAAEHAfEDBgcH6gMHBwcEBwfjAwcEB+oDBwcB8QME/wMODhUBqQQEB5sEFQ4CDqkEAgcOBwcHDvEDFQcHAwcHHAQHjQQOFQQHBw4OBgcHBxXqAwcCFQcEBxXqAw4CFYYEAgcVARUCBxUEDuMDBwcAAhXVAwEVARUB4wMCEAkAAQkAAAEJAgcHAQcBBwACB6QDAgcHAxWIAw4BBwEHAZ0DBQcHnQMHBwMHB6QDAgekAwKkA/oCBAcHBwcDDgePAwMHFQcEBweIAyoEBw6BAwcGBwcH8wIOBwEHAweIAw4CiAMOAwcHBwMHB48DAQcAAgekAwEOBgeIAwcH+gIHAweIAw4CiAMOAweWAwcBBwEHAQcAAgePAwGWAwQHnQMHBwQHB50DBwQHB48DBwMHlgMHApYDBwQOBxXzAgMHBw4FBweIAwflAgUHBweBAwcEDoEDB+UCAgcHAgeBAwIHDgEHAQcEBwcO1wICBwcFBwcH0AIHAgcOBAcOwgIOAwcH1wIEyQIHBwcAAAHsAgGBAwEHAYEDAYEDAgcOAgcHAwcH+gIBBwIH8wIDB+wCBwTsAgcH0AICBwcCB+wCAgcHAgcHAgcHAQcDB94C5QID3gIHBwIH1wIDB9ACFQXQAgcOBwcFDuwCDgetAgMHB4EDBAcH7AIOBAcH5QIHBQflAgcHuwICB+wCAfMCAuwCDgEHAQcBBwHsAgMHB+wCAAMH7AIHBAflAgcHAuwCBwAEB94CB9ACAQcABAcH1wIHAwfXAgcC1wIHAQcAAQcCBxUCF60CAQcBBwABtAICCMICAcMCAcICAQcCB7QCAQcBwgIDBwfQAgIH0AIC0ALQAgIHBwADBxW0AgMHB7sCBQcHBw6fAgIOBwQHB60CFQMHBwcDBwe0AgMHtAIHA6YCDgcFBwcHB+EEA7QCB8ICAge0AgMHpgIHAqYCBwEHAckCAAIOuwIBBwHCAgIHuwIABQe7AgcHBwMHyQIOAgfCAgPCAgcHBAcHuwIHAgfCAgK7AgcBBwMHBwcBBwEHAQcBrQIBtAIBwgICBwcCB7sCAdcCAQcBBwEHAQcBuwICyQIHAQcCBwcBDgMHBwcDBwcHBA6tAgfJAgEHAAYHBwetAge0AgMHB7QCAge0AgOtAgcHAQcBBwIHBwGtAgEHAbsCAAG7AgIHBwG0AgIHtAIBtAICB7QCAgcHAgetAgEHAAEHAa0CAQcCDpgCAQcBBwGYAgHlAgMVB9ACAQcBBwEHAdcCAZcGAgcOAQcCB8kCBAfCAgfAAwEHAwe7AgcCuwIHAwcHtAICB7QCBAcHpgIHBgcHnwIHB84DAwetAgcCrQIHArQCBwIHBwABBwEHAZ8CAAIHnwIAAQcAAZgCAgeRAgABBwABgwIBBwKRAg4BBwKfAgcEBw4HBwUOBwfXAgcBBwEHAQcB1wIB3gICB7kDAQcCBwcAAbkDAcADAQcBuQMDuQMHBwIHwAMCwAMOAAMHB8ADAwfAAw4DB8cDBwLHAwcDB8ADBwHOAwEHAc4DAgfHAwACB8ADAAABBwEHAQcCDrIDAQ4B1QMBBwEHAAMICOMDAQcBCAEHAQgBDgEOAgcHAQcBBwLHAwcDBwfAAwUOuQMHDgcBBwHVAwEHAQcBCAEIAQgBEQIWpgMBCgEHAQcBDgMHB5YDAwcHBwIHlgMCBw4AAgeWAwABBwIHjwMAAY8DAQcBjwMBjwMBBwIHjwMBBwGPAwIHBwGIAwIHgQMBBwGBAwEHAvoCDgAAAAEHAgerAwEHAQcBBwEHAQcBBwQHFYEDBwEHAQcCBwcBBwEHAgcHAQ4CDuUCAhUHAgfeAgEHAwccwgIBBwMOB9ACAwcOBwMHBwcCBw4CDskCAAIHwgICB7sCAAMHB60CAgcVAg6mAgIHpgIBBwACB58CAAEHAAGRAgEHAgf8AQGKAgAAAYoCAAEHAQcAAQcBBwABBwEHAQcBBwEHAQcBBwEHAAEHAQcBBwEHAAABDgIJBwEHAQcBBwEHAAABCAABCQABBwEHAACBCwMAAAAA+P9/AID//w8GHwAAAADw//8HAP7/DwI/AAAAAPD//z8A//8PAj8AAAAAwP//HwD4/w8M/wEAAAAA//9/AID/D3kAAAAA+P8fAPj/PwAAAwAAAACA/wMAAP8PAAABAAAAAAD+/x8A+P//DwEAAAAAAP5/AAD4/w8AAgAAAAAA+P8HAAD//w8DBwAAAADw/z8AAPj/DwQAAAAAAAAAAAAAAPgPAz8AAAAAgP//BwAA/w8E/wAAAAAAAP4/AAD4DwP/BwAAAAAA4P8PAPwPAf8PAAAAAAAA/g8AAA8D//8BAAAAAAD8/wAAAAT//x8AAAAAAPz/PwAAeAAA+P//DwD8//8AAAABAADA//8/AMD//wMAAAEAAOD//wMAgP//AAAAAQAAAP7/HwAA/P8BAAAe4P8/AAAAAAD4/w8AAAXw//8BAAAAAPj//wAAAYD//wcAAAAA8P//AQADwP//HwAAAADw//8fAAT4//8PAAAAAAAAAAAAHA8AAAAAAAAAAAAAAA5gAAD8//8fgP///wAAAAMAAPz//wMA//9/AAAAAQCA//8/AMD//x8AAAADAAD+/x8AAPz/PwAAAAIAgP//AwCA/z8GAAAABgAAAAAAAAAA/AcAAAAXAAAPAAAAAAAA+A8AAAcAAPD/AwAAAAAA4H8ABAAA//8DAAAAAPj//wABAPz/HwAAAADA//8PAAEA+P//AAAAAAD//38ACQAAAAAAAAAA4P///wEaBwAAAAAAAAAAAAAADgIDAAAAAAAAAAAAAIAPAg8AAAAAAAAAAAAAgA+xAQDA//8PAPz/zwEAAAABAOD//wDA/z8BAAAAAAEAwP8fAADwPwAAAAAAAQDw/w8A/P8PAAAAAAACAOD/AQCA/wcAAAAAAAEE+D8AAPz/AwAAAAAABf7/AQCA//8AAAAAAAAFAwAAAAD+BwAAAAAAAAr/AQDA//8HAAAAAPgPAw8AAPj/AwAAAAAA/A8CAQDg/38AAAAAAID/DwF/AOD//wMAAAAAgP8PAQGA//8/AAAAAAD//w+SAf//HwDg//8BAAAAAAAF//8DAPj//wAAAAAADwH//z8AAAAAAAAAAMAPB///A4D//38AAAAA4A8FAAAA8P//fwAAAAAAAAT/PwDA//8/AAAAAPAPBv8HAP7//wMAAAAA/g8=";
  }
});

// src/nav/donnees/crepuscule.js
var crepuscule_exports = {};
__export(crepuscule_exports, {
  default: () => crepuscule_default
});
var crepuscule_default;
var init_crepuscule = __esm({
  "src/nav/donnees/crepuscule.js"() {
    crepuscule_default = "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AQcBBwGsBgQHngYOBwMHDpcGBA4OiQYVAQcEBwcViQYBBwQHBweeBgEHAiOCBgEqBBGJBg4cARUBDgKCBg4BswYBBwQHBwcHAQcFBwfPBgcVAwcHzwYEB88GDgcDBwfkBgcHBwfBBgcOBwQHB8gGFQMHBwcFBwfPBgcOBAcHBwcHBwcHugYHDg4FBw4HBxwEBwcH1gYFBwfBBg4HBQcHBxwHAg7IBgMVBwcEBw4O1gYFFQe6Bg4OAgcOAesGBgcHDrMGDgcDBwcHBQcHB7oGBwMHB8EGBQcHugYODgMHB88GBQcHyAYVFQEHBAfWBhUVBg4VyAYOBw4CBw4DB+sGDgMHDtYGAQ4DB+QGFQIO6wYBBwHyBgEHBAcHgAcVAQcAAY4HBAeqBwcOAgeqBwIOBwUHFZUHBwcEBw6xBwcEBwcHDgIOBwUHBwf5BiMCBwcBFQMHDo4HAgcHARwDB4cHHAIHnAcCBwcBBwEHAgeOBwQHhwcHBwEHAAMHgAcHAAEHAgcIAQ4CDgcDFdgGCQIHFQEVAQcCDsgGAgcHAwgHugYBBwEHAQcBBwUHDqwGEAkDBwcHAgcHAwcHBwIHFQIHDgIHBwUHB9YGEBACCQcBBwIH+QYBlQcCB4cHAaMHAgejBwQHBwecBwYOB44HDgcHAwcHBwEHAwcHlQcBBwMVgAccAgvbBwIOHAQq8gYVHAIODgEcBAcHFSMCDg4BFQKHBxwBDgIODgILMQEKARUEHN0GDgcCCoAHAQcEBwcHDgcHDhWzBg4HFQQHBwcOAwcHBwQHFcEGFQMHBwcDBwcHAQcBBwEHAQ4BsQcBFQEVAQcBFQQHvwcVBwMHBwcCBwcDBwcHAwcHBwEHAwcHBwMHBw4CBxUFBwcHBwcEBwcODgIHDgUHBwcHBwMOB5MIAgcOBQcHBwf3BwUOB+kHDgcDBwcHBgcO2wcODgcEBwcHBwIHBwUHB9sHDhUCB/4HAw7bBxUEB/AHBw4AAgcHAgeaCAEHAgcHAgeaCAACBw4CB5oIAZoIAQoCDpoIAg6oCAIHBwLLCA4CBw4DBwfSCAIHBwUHDge2CBUEBwcHywgBBwEOAw69CAcBBwIHBwMHB68IAwcHqAgAAAUHqAgHBwcCB7YIBAcHoQgHAgeoCAABBwIHxggBBwMHtggXAQ4DBw64CAEHAQcAAg7ECAExAQcBCAEHAQ8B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B/cHFRUVAwcODgQHBwcHBgcH/gcVFQ4GBwcHBwcHBw4HBxXiBxUOAwcHBwUOBw73Bw4DBw4HBAcHBwcDDg6TCAIHDgUHBwf+BxwBBwMHjAgcBYwIDg4H8gYABQcOB/4HFQUHBweTCBUDBw4HBgcHBwfpBxUGDgf+BwcODgMHDgcEBwcHDgUHBw73Bw4DBwcHAyPwBw4DBwcVAQcBBwQHFQcOAYwIAQcCBwcDDggIBQ4H2wcODgEIAggHAgeTCAIHjAgBoQgBDgQHjAgHHAEHAQcAAAIHrwgCB6gIBAcHBwcDBw4HAwcHoQgFBw6FCA4HAgeMCAQHhQgHBwKTCBUCBwcBBwEHAQcBBwADBwf3BwIHBwUHB/cHrAYHAwf3B7MGAfcHBgcHB+IHBwcB9wcFBwcH1AcjBg7bBwcHBwcCBw4CDtsHAQcBzQcCB+IHAQcDBwfNBwMHB80HAwcHxgcDB80HDgIHBwIHzQcBBwABBwIH2wcB2wcC8AcHAQcBFQEOAwcH1AcCBwcDB9QHFQIHDgIHBwQHBwcHBQcHDsYHFQQHBwcHBwcHB78HDgcHAwcOBwUHBwfGBxUGBwfGBwcOBwAEB8YHDhUC1AcVAAEHAAEHAAEVAw4HDgEVAwcjDgMOBw4DBw4HBQcHBw4HBQ4HBwfUBwQHBxUHAwcVBwMHFcYHAQcAAwcOBwIOKgIjqgcEBxwHFQQVBwcOAxUOFQEOBA4HBwcDBwcVBQcHHA7kBgUHDgcH1AcFBxUOBwcCIwcAAAUHBwcHBwEcAg4VAhW4BwIVDgMOBw4BFQUHBwcHBwMOBw4DBw4HBQcHBwcHAw4HDgMHDgcEBwcHBwIOBwMHDg4DBwcHAQ4AAAEHAQ4GDg7WBgcOBwIOBwUHBw7dBhUFBwcHB9YGBQ4H1gYVDgMHDgcFBwcHB9YGBQ4HwQYVDgMHDgcEBwcH1gYGBwfIBg4HBwMHBwcEBwfWBg4BBwLdBgcAAwcH1gYGBwcIDgjIBgYHBw7BBgcIAwcHDwMHBwcDBwcOBQcHB7oGBwEHBAcHB6wGBA6sBgcVAQcDswYHDgIHBwEHAQcBBwEHAdYGAAMHB90GAQcCB9YGAQcAAQcBDgIOBwHBBgIHBwEHAAEHArMGBwKzBvQFAgcHAgcOAwcHlwYDBweQBgEHAAGlBgIHrAYBrAYEDgcHkAYBBwEHAgcHAgeQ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BwEHAQcAAdUDAQcBDgMVqwMOAQcCBwcBwAMBBwEHAwcHnQMFBwekAw4HBAekAw4HArkDDgQHBwcHAw4HqwMDBxUHBAcHpAMqBAcOnQMHBgcHB48DDgcBBwMHpAMOAqQDDgEHAg6rAwEHAAEHAw4HqwMGB6QDBwf6AgcDB6QDFQKkAxUDBwerAwEHAwerAwcBBwKrAwcCB7IDAbkDBAfAAwcOAwcHwAMEBweyAwcEB7kDBwcCwAMHBQ4HDqQDBwIOBwUHuQMHB9cCBAcHsgMHAgcHAwekAw4AAgcVBQcHBwePAwEHBAcOiAMHBA6IAwcHBgcHB/oCBwcBDgEOAgeBAwGPAwIHBwEJAQ4DBwflAgAB7AIB8wIBBwHzAgH6AgEOBAcHB/MCBAcHBwcFBw7lAgeIAwMHBwcCBwcEB94CDg4C7AIOAgcHAgfsAgIHBwIHBwIHBwEHAwfeAogDA94CBwcCB9cCAwfQAhUF0AIHDgcHBg4O3gIOB9ACAgeIAwQHB+wCDgQH7AIO3gIDBwflAgIH7AICB+wCAuwCBwHzAgEHAQcBBwHzAgMHB/MCAAMHB/MCAgfzAgMH7ALeAgPsAgfXAgAGBwfXAgcHDgIH8wIAAwfsAgcDB+UCBwMH3gIOAQcAAAHeAgEHAewCAgflAgHsAgEHAgflAgEHAfMCAwcHBwQHBwf6AgMHB4EDAwfzAtcCA/MCBwcCBwcAAwcV1wIDBwfeAgUHBwcOwgICDgcEBwfQAhUDBwcHAwcH1wIDB9cCBwPJAg4HBAcOB4sFBA7JAgfJAgIH1wIDB8kCBwPCAgcHAAEHAQcBBwACDtACAgcHAAHQAgAFB8kCBwcHAg7QAgIH0AIEBwfCAgcBBwgHBwetAgcHB7QCBAcHuwIHAwcHuwICB7sCAcICAQcBBwEHAbsCAcICAgfJAgEHAckCAgcHAge7AgHXAgEHAQcBBwEHAcICAgcHBQfCAgcHrQIByQIBDgMHBwcDBwcHAw7JAq0CAQcAAwfCAg4DB7sCDgMHtAIOA7QCDgcBBwEHAgcHAg6tAgEHAckCAAHJAgEHAQcBwgICB7sCAQcCB7sCAwe0AgcAAbsCAQcBtAIBBwIOmAIBBwEHAZgCAgfeAgHlAgEHAQcBBwHQAgIHlwYB0AIDBwcHAQcCB54GAweXBgcCBwcDBwcHBgcHB5ECBwcDBweYAgQHkQIHBwMHkQIHBA6KAgcOAgemAgMHmAIHApgCBwKfAgcCBwcAAQcBBwKDAgcAAg78AQEHAAH8AQIHigICB4oCAAGRAgACmAIOAQcCpgIHBAcOBwcFDgcH3gIHAQcBBwEHAd4CAeUCAgfAAwEHAQcBBwLAAw4BBwHHAwHVAwEHBAcHB84DAQcDB+oDBwIH6gMB8QMB6gMCB9wDAeMDAgfcAwHjAwHxAwEHAAIH4wMBBwABBwHcAwABBwIO3AMBDgH/AwEHAQcAAwgHjQQBBwEIAQcBBwEOAQ4CBwcBBwEHAvEDBwMHDuMDBQ7jAwcOBwEHAf8DAQcBBwEIAQgBCAERAhbQAwEKAQcBBwEOAwcHwAMDBwcHAgfAAwIHDgACB8ADAAEHAgfAAwABwAMBBwIHuQMBBwEHAbIDAQcBBwMHBwcBBwIHlgMBnQMCpAMHAasDAgcHAaQDAgcHAgeWAwAAAgePAwABBwABBwEHAQcBBwEHAQcBBwEHBAcVwgIHAQcBBwIHBwEHAQcCBwcBDgIOpgICFQcCB58CAQcDBxyDAgEHAw4HkQIDBw4HAwcHBwIHDgIOigIAAgeDAgIH/AEAAwcH7gECBxUCDucBAgfnAQEHAAIH4gEBBwABBwAAAQcBvQEBvwEBBwACB68BAAAAAQcAAAEHAQcBBwEHAAABDgIJBwEHAQcBBwEHAAABCAAAAQkAAQcBCQCgDAAA+P8fAAABAAAA/wAAAAEAAAB+AAAAFR8AAAAAAPgBfwAAAAAA/gL/AwAAAMD/eMD//////wMDAPD///8PAAEA/P///z8AAYD//////wEBAMD///8DAAEA+P///x8AAQAAAP8AAAABAADA/wMAABUfAAAAAAD4Av8BAAAAgP8B/x8AAAD4/wL/DwAAAPD/Af8/AAAA/P8C//8AAAD//wT/fwAAAP7/Af//AwDA//8E/v8DAMD/f4UB8P//////DwH8//////8/Af///8P///8CwP//////AwH///8A////AwD4////HwAC//8HAOD//wMA/B8A+D8AA/8/AAAA/P8G/wEAAACA/wz/BwAAAOD/AQB/AAAA/gABAPj///8fAAH/fwAAAP7/AcD/BwDg/wMCwP//////AwH//wcA4P//Avz//////z8C//8fAPj//84B//8/APz//wH//wcA4P//A///AAAA//8LBwAAAAAA4AgAAMD/AwAABAAA////AAAGAPj///8fAAKA//////8BkwH/BwAAAOD/BH8AAAAAAP4D/wMAAADA/wN/AAD/AAD+Bg8A4P8HAPADAAB8AD4AAAcAAPz/PwAAAwDA////AwA=";
  }
});

// src/nav/donnees/zenith.js
var zenith_exports = {};
__export(zenith_exports, {
  default: () => zenith_default
});
var zenith_default;
var init_zenith = __esm({
  "src/nav/donnees/zenith.js"() {
    zenith_default = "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ANUDBAjJAQcGHwkEJwgGTQEKAwEKAAoGEQcCBAgGHgcCJwgGAAcCAAgGBAUGAAgCAA8CAAoEAAUCAAwAAA0GAAYAAAYAAAsGAAgAAAYCAAsEAAYAAAcGAAYAAAQAAAIAAAkErAkBBgAGAAADBgAGAAAGAAANBgAGAAAGAAANBgAGAAAGAAAGAAARBgAGAAAGAAAGAAARApwJAASbCQYAAAYAAAYAABEC8goGBPEKBgAABgAADwYABgAABgAABwYABgAABgAAEQQACgIABgAABwIABwIABgIABgAABgAAEQQABgIABgIACwIABgIABAKrCQkCrAkQAKsJCwIAAQIABgAAAgAABQQACgQADQYABgAACAAABwQABQIABgAACAAAAwgACQIAEAQACwQACAQDBQYABgYDBwQABgQFBgAOCwIBDARmDwQZDAYuBgqMARECZwYAhQEDAlwAAoYCBgQACgChAhECogIECM8DAwosEgDBBwkGwgcIBL8LCwbsBAwEzQYPBs4GBgLZBwAQgQQAFP0EABS9AwoACAIABwsQeQAUAQAKCgAKAAAKAAYEAAUGAAwAABEIAAQMAAACAAACEQAEIw4CGwAK6wIU4QWoTg8MDAoEAAUCCgIWAAoAAAsKAAwCAAUGAAECAAgCAA0GCQwAAAAGAAsEAAwCAQAGAAsCAAwECgsGHgwAIwEIEgIAbAAGqwELBMoBDALLAgAGtQELBB4MAqEBDwblARAALgME0QEGAjYHAokCAAj9AgMC4wEBBJMCAwLtAQQohxUCCOcCBQajAgoa5wEABgkEBjILBL0BCAowBwInCAYxCAAeDwIJCAYdCAAODwINCAYACAACDwICDAYDBQYEBQYAAAYABgAABgQABwIABQQADgAADQYABgAABgIACQQACAQABgAACwIABgQABgAACwIAAwKsCQoCqwkFBKwJDACrCQUCAAUErAkOAKsJBQIABQKsCQgAuQICALMBAgCxAQ0CoAUEAAACAFcEAK0CBACtAgUCxgMCApcBBACtAg0CtAUEAAACAFcEAq0CAAJMAgCzAQIAsQERAqAFBgAABAKrCQYAAAsErAkEAqsJBgAACwSsCQICqwkGAAAFBgACAgAEAAAFBAABAgAOAgALAgAGAAADBgAGAAAGAAARAgAMBAALAgAKAgAGAAAPBAAIBAAFBgAQAAAHAgAACgMIAAEPBAIIBAEIAAENBgIIAgoFBgoKAjgNBg0ABj4GAEUABoQBBgB/BAR3BQJ4BASNAgkGvAEMAIEFEQSOBgIAPAgA/QQHArIDAgB3DADNBQ8CzAUCBKkCAAR1AAJrAQ6ZBhAGxwQJEkgGIOcFBRTxBAUEiwIADAAEAAQCBAoAFBAKCAAJFgAFFgAIBAACAgACAhEEBCEM5wWkSwcIHxIOIgUMBAUCCgYIAAUIAAoGAAcEAAcGAAQAAA4AAAkOAAEKCQMGAQQEAAUKAwYAAQAKBAwIOwsCAAAKqQEGBqECAAq9AgUGzQIIEKMHC0LPGgICBwEEGQgCYgIAGgcIgQIAAhEAAioIBjwJCN8BDADoAQAEAwcI5QEACGEIAFAHCIsBCAAYCwgnCAAEBQgDDAAABQYACAIACwYEAgIABwQADAAABQYABQIADAZcBwJbCAAAAAQABwQABgIABgIADQQABgAABgQABQIABwIAAgAAAgAAAwLYAgIAsQECAKUBCgAADQLgAgQA3wIAADIEADEBAgADAsoBAgDJAQAAMgoAMQkCAAQAAAMCAAMC2AIEANcCAwIAAgAABgAABgIACwQABgAABwYABgAABgAACwYABgIABgAACwQAEgIADwQABgAAAgAABAgABwgACgYDBwQACAQACQYAAAgBCAASBwgRDAAUEQgMCAACCg4/DwJaCAjFAQYGtQINBMoBBATDAgUCAgQC9wEGAHEDBK0BBgBFAgTbAQ0GvAEQANcDCwZeAwJoEASjBAUUyQQBBk4KEjQLBD4ACJUBCgIlAwiDAgIE5QEADukCABSPAQcUEgUOAAYGAAMUABbNBYBMBAAuCgqbAQAIGwUOCgkGAAoAAAICAA0IAAoAAAMKAAIaCQEWAgUCAxIUiAIPAqMCCgK4AgQEUAECYQIKvQQLBu8DCAI3AAzVBAACVwMCPwYKuQQLTr8ZDAT/AQECCgQAjwIBAqYBCQSOAQgI5wIHCKICBgSJBAAK3gEHAjIMAMsBCQqqAQgCGwQCaQsEjgEIAmsFBmwKAM0CDwbQAgwAJwYA7wEBBLABCQJoBgAJBQYKCAIFDQIKDAYFAgALDQISDAAFAgKOAQkGhwEKBIgBDQSHAQ4EiAEHAocBBQYADgCIAQACAAcChwEEAAAAAgACAIgBAgBxBwQVCgAPAgAZEQYqEAIZCwYaAwIAEAAfDwogCgIFCAB9BwiAAQgAfwsIgAEIABIHCA0IABwHCBUIACINBicKAggIADYNBi8EDhEKEt0CCwQ4DAidAw8GOQQGuQMFCuMCEgClAQ0ELgMEcwYCVAIAEQAEuwEKAN0BCwKsAQQCtwEBAg0GAlULAi8EBIABBgAiBQhLBgoMBAjPAQkKmwEGFL0BCRiDBRqFBYxLChjPAQsUCggAAAEUAAEKAAEKCQUSAQQECAYWxAEFDGkKCPsBBwzVBQQCiQEADIMFCwiNBAAOmQUAdsUbAAybAQQEpwMDAuwCBACDAwAG8gEBDKoDAQh6AgbQAggAAAcIAAgAAAgAAAAEAAACAA8CAAgAAAgAAAAGAAsCAAYAAAsCAAoGAAcEmQMABCoIAPACBwbzAgIAvwECANUBBAKKBgMCrQYDBMACBgCRBAICkQEBBoYDAgD3AQACeAIAjQEHArAECAC/AwEENgcEjgQEAN8BBABxAgJbBADzAQIAQw8C+gYMAKcFAgAjAgAUDwjmBhAAsQIAAkQDAtoBAgBLBQSqAQYATAcGWQECBgAIVQwA5wENBmYABmsEBoEBAgAPCQomEgL9AgEEDgIAFQUMnQICBrkBBAStAQ8SvQYGCDAHBmsOBqYDDQLjAQICtAECABACAmIEAoICCQTrAgwA5AQLAvMEDgDaBAQAbwcGvwIHAtsDAQbvARAA0AUJAv0DCgjqAgkEjQMABCsAFmQABCUFBIkDDgr+AQsEiwYACH8MBLoECwrTBgAUFwEKOwAanQEmtwWUTAMEAAMOCgIGCQEQCgEECQco5gEGHtcFCNgB7ScFAgAHBgACAAAGAAAFIoMCDAAADRzXCAACngIGCvICAwLsAQQADQQAswEDCpgCDAAsBwrVAgkgywMODqMEAgI/CRLBAQUikAQKAEcIBKUDDwS2AQAGuwEKAJwBBACPAQcEFgoCdw0IiwEKAkcFDB0HBlYOABoFBA8EBAUCAgwNBMoBDgChAQsGjAEOEtUBDQ7lAg4MuAUNBq8FAgp1AAZNAARRAgQDAwr5BA4OhwQCAgEQ1wW+SwQmZgAEHA0M0QEDGAUCInwOAKEEAQq5BAAG3QICAHUCAGcAAmsHDhUGBv8BAAQGABANDawB9xkOAAAFAvACAgB1AgB1AgB1BQLiAgIAdQIAdQIAdQECDQIAAA0EAAYAAAYAAAsCAAwAAA1sjQgSAIECCTqjBwAYIwYIDQMEEwEIFgoCHw8ICAgEDQYAAAsCAQwECgsGQQwEPgMCBAQCCQIGBwUGHwsEkwEOBpYBCw5REAhgCRosAhqWAQAGeQEgvREYyQX4UAMKXwIEMAMk3wMMGIkNBwa6BAMKqgECANkBAwLiAgIAswEEALUDAQKoAQESiQcCAEkDCEwMCk0JugHXFQAKAAYAAARgvwgBAkEJBpMBChLNAgVQ6wcECAADEBIFCBEMAA4LBgsGBAEFAgQMAggFAgsACgAKAAwPFBEBFAkICg4DBAEGGgYCCAgCDjMCCMECCwLjAwIi9Qsg9wWuSQkKiAIGAtUCAwaIAggAhQQRAvYIEADRBwkiowIAAlUAAmcAAncAAnUABqsCAQhNBgqbAwcCsgMGAPMCBAB7Cwj4BAoA6QQFDC4GAHEJElYKEmMFIBYMCPYBCwyKAQaKAYUVAAoABgAABQIACQSXAgReowcDAj0CHrcGDDDFAwcIHAMEiQEGIoECAwIAChIKBQgACgQAEQICBgAABgABBggACQICBw4LAgYACAIKCRIJCAYKAxIJBAwABSjNBQYGvwEIBoMCAQTBAhbxBaxDAQ7dBQkONQIG/wIEAOUBCCSHBA8MDAQWDQgsDAQKEwUICQECBwMGAQwAAwMGRgkEogEMAgUDBKwBCQQeDgCKAQAGtAEAAioLArcBDAL8AgMEcwQA5AINBK8FCgLWAgQA6AEBBp0BCQLHAwgEtAIAAhUEAI4DDwLtBxIA/gcDAqsDAQKHAgUEnwMMANwEAwKLAg1g8xQMBAACAAAHBAADBgAGAAAGeuMTCwLGAQEITRAA/QMHHAkIFBIBDnQHCBkBMFUKAAAJCgAGAAAGAAABBgAHCAABAgAGCAAJEAAKCgAGAgAACAABEgkDFhIJDEAALNsRAAxxGP0FykIKTPMHAgAAAgIAAAoAAxAABwoACgQABQYEBgADDwIECgQABQYLBgAMAQYRAAYuBQY/BgBuCAADAgI/DQQaCgTUAQ0CiQEKCIwEAQjgAwYAFQIAuQQHCJIJAgJ2AgIWAgD3AQICQQcEgAIEACACAL0BCQhnAAISAwiNAgIAUggALAIC1wIBCrkCBV6xFQYAAAYAAA0CAAKGAbMWAQrnAgIACAICZwwAhQELBp8BBQIiBgjxAQwIcAsIoAEACmwAENABAARGAAYGDAIeCxJDARwKCgAACwoABgAABgAABAYACQYABggACQoABAAACBQADQoABAQACAAABwYJACAVDAwaEQIDDghtDQRxBgrfAwII2wICBpMCDO0F8jkBLM8GDBAdARwGAwoACgAAAQYABQQABQIAAAYABAIADAAACw4JAwoLDBpECw7qAw4AqwIPEuoKDATHAgICEQ0UBgYAgQEEAj8AVO0VAAoABgAACwKrAgGEAbEYCgA5AhrlAw0m8gEQCuwBCwI8DgIxCwZIDARJCxATARwKBggACQIACgAABQYABgQABQIACgYACwQAAgAADgIACQgACAgAAxgABQQAAQ4JAwYBDgQGACZbAwbnAQIIiQMEEPkFFPUFyjULLNkCABqkAQIAAAQAAAQMCgQEABECAAoGAAAKAAkSAAoWCQcg0gEGCAIEAnUHFIAIBACRAQICGwICsQECAkkCAh8PELoCBAIdA1DTFA4I2wEJAtwBCgjbAQt+mRkAGpsECAQjBATCAQQO0AMLLIkBAwYEDgABCxAAAx4KBggACAYACQgAAQYABgAABgQABQIABgQACwgACAYABxQJEAAAEQoAChJOAySBBQQAAgYGkQENGIsIEvcFpDcCCh4IEGEACD0HDjcIFjYABAAEEAADBgABAgoFCAAMCgkBLGELHAESEhARApwFBAShAgYOnwEIVuUOEQKfAQoAAAUKAAB81xgEEOYBBwr9Ag4CEQUGIQcSiAIICNIDAgIiARD3AwQEBgkYtQEODgANBgoBKgAECgAKCAANAgAMCAALAgAIJgEHGtoBCgKXAQYGNQECVQMWhQgGBikQ/QW0NAAI9wEAFoQBBwYKAg5TABCtAgMGLAgUGwcGXgwOHwMGFAAOBAQGAg0MEgoILgYGKgkEGwQQrQEEBlMFBJEBBgRuCR72AQQEIwQG0wEHBlsGAg4IAl4NUoMMCgAAA4gBpRoFEBoMAJ8CDxLgAQYCKAgAjwEEBD8DELoBAgQCDRYhDAQBAAQTAhAADRQKAAQAAAoACgAJCQYKAA4AAAYADgYJDQIKAAYADAYJAAYACwgKCAYJAxQABSwvAgrhAgoKEha9BfYpAAg2ABaGAwAUPwAKWAIGDwAW6AIPSPcGCg5LAApUARBdCAiHAgIa4wwDGoICAgCmAQECzwECAK4BAgCkAQ8EigEOAAAPCgAKAAAGAAANCgAMAAABBN0DBATQAQBaxxoDCgQFBgIFBsgBDATRAQQSqQELGogCDgCeAgMi+wMLRsABAAYAAA4BDgRCAgggBxRNAAoIAwoNChBOABiJAQAK1QENHtUBBgaSAQ7tBawuBA5RAArNAQAQHQYUpgUACBwACnEADLwCAAYAAAr6AgYSiQERCO8EEADKAgcMrQEKAEYDDr0DC1DNBgIM/QQOBBMREIsIBgToAgIAXAIENgkSJAYEFAoACw0KDAYAAAgACwIAAAsKDAoACwAIMQUQjwgBAukBAALhAgAC+wECAo8BCATLAhEMdQYARQUGMhAC3QMJCpUBBQrJARICgQEDBCgNKkcIAEgAFDEAGIACBxIvDgagAQkUywIGBAsIBEQREqUBAhQvCAjyAQgEDQACGgUIFwIYbgAOdwMMxQEEBBUACv0BAQJABgbhAQEMnAEFGiECCDgEBhUCBgQKwwW+KQAQogUACtoBAQxXDECaAQAINAAQnAEPAscBEAZKEQzTAwQGYgMIqQESBHYRBkMSBmERBgIEAC4ICPcCAhD/AQAKfQAM8QQHDI8EAgI7BgCgAQMGhQEACjIDDhsIAgQEABQDAhEFDAACCAABAgAEAAACBCMFFu0LAwTTAwoMZw0GowUGAiQKBIoCAwjtAwcIuQIGJvQCAQgKBQTFAgEw0gEMAIYCASbVAQMW5wEICFwEJLABDxJQCgrAAgsKkwQMDJMCBQiVAQYkwQQEBHALIswCBgY6BQi5Ag4E3gMK6QXaLAEUpwEACLQBAAywAgQEfgAS/gECBAcADOsCAAIIAAhaAAjMAQAKQQUIfQACJQQk2QIJDJwBDBhgABTNBgUKgQIBEIkDABKdAgAOyQMCBMoBAwQCBhBWAwSXAwEU2wEIAPABAhSzBQEcuQcANPsFAQIjB5YBkQUEHogCCACmBQVA6QoEBt4BAghmAARACyLZAgYqzQEGBkIABD8BCAEHAn4HAgd3A3cOyQIBCAG2AQG9AQG9AQHEAQGDAgQHB/wBBwIHBwMHB/UBAfwBBAfuARwOAAHCAgHCAgHQAgHXAgIHBwMOwgIHAQcBBwEHAQcBBwEHAgemAgEHAqYCjwMBBwOYAgcOAbsCAQcBuwIBBwEHAa0CAQcBtAIBtAICB8ICAAMHDrsCAQcCB8ICAsICBwIHwgIABQcHyQIOBwLQAhUC3gIHBAfeAgeyAwMH5QKrAwHlAgIH5QIAAgflAgHsAgIH3gIAAewCAewCAgfzAgABBwHzAgGPAwIHjwMBjwMCiAMHAQcBBwGPAwEHAgcHAgcHAQcB8wIB+gIBBwGBAwKIAwcBiAMBBwEHAgeIAwIHiAMAAYgDAgf6AgIOBwEHAgf6AgP6AgcVBQeIAw4ODgAGDoEDFQ4HDgMHBwcEBweWAwcEBwePAxwBiAMCB6QDAwerAwcDB50DDgGrAwIHqwMAArIDBwG5AwACxwMHAgfHAwABBwIHwAMBwAMBwAMB4wMBBwMH3AMHAQcB1QMB4wMB6gMDB9wDDgHjAwEHAgfcAwH4AwGNBAIHBwKNBAcBBwIH/wMC/wMHAQcC+AMHAgeNBAABBwEHAY0EArAEDgK3BAcBtwQCzAQHAwcHvgQBBwADBw6+BAUHBwfTBAcFDgcHxQQHBA4VtwQHBwcHDgewBAcVBCqpBAcOAgeiBAIOBwMHDrcEAgcHAAIHtwQBvgQABQcVlAQHFQMHB6IEAAIHqQQBDgIHogQAAgepBAACB7AEAgcHAgewBAACB6kEAAK4BAcDB7AEBwKxBAgCB74EAQcBBwEHAAEHAaIEAgcHAQcBlAQBBwGpBAEHAQcBmggBBwQHlAQHDgEHAxX/Aw4CBw4DB40EBwQHhgQHBwIHBwEOBQf/AwcHBwONBAcHAo0EBwEHAQcBDgIHBwO2CA4HAfEDAgfjAwHqAwEHAQcB3AMBBwEHAdwDAgcHAgfIAwABBwIH1QMBBwEHAgcHAAMHzgMHAg4HBA4HB9UDAwcOBwMH8QMOAgf4AwEHAQcBFQIH4wMCB9UDAAIH4wMDB9UDHAQHB+MDBwHqAwHjAwIH6gMCB/8DAAIH8QMBBwEOAgfqAwACB+MDAeMDAeoDAwkH4wMBBwACB90DAQcAAeMDAQcB6gMBBwIHDgIO4wMBBwHjAwQH6gMHBwQHB+MDBwQHB9wDMQQHB+oDDgIH+AMFBwfqAw4VBAcH8QMqBQfxAxUHDgUH/wMHDhUFB40EDgcjBKIEDhUHAwfMBAcC0wQHAQcBBwIIBwEHAQcBzAQCB74EBA4HB7cEAQcEBwcOqQQDBwmwBAIODgEOAAIHtwQCBwcCDqIEAw6pBAcBtwQDB6IEBwIHBwEHAw4HmwQBBwEHAZsEAwebBA4EBwcHBwIHqQQBBwEHAakEAge+BAADDg7MBAIHBwAAAgfTBAABBwHMBAEHAswEBwHMBAHhBAEHAeEEAQcBBwHoBAEHAQcBBwHhBAEHAQcB2QgFBwcH2gQVAgcHAwfaBAcDB9oEBwIOBwLoBAcCBwcCBxUCFQcDBxXMBAIV0wQCBxwCDg4BDgIOBwHTBAIHDgEOAg63BAMVBwcCB74EAr4EDgIHBwIHBwIHBwEHAge3BAK3BKkEAQcBBwGpBAEHAQcBogQBBwIHBwEVAakEAQ4AAgcHAQcBDgMHogQHAAGpBAIHBwMHmwQOAAOiBA4HAgcHAaIEAAIOlAQEBwcHBwIHHAEOAAEHAggIAQcBBwEJAQcAAgfqAwAB8QMB+AMDBw7qAwEOAgf4AwEHAQcAAfEDAQcBBwEHAgfxAwEHAgfqAwHxAwEHAQcBBwHqAwEHAuMDBwTjAwcHBwEHAgfqAwTcAwcHsAQBBwIH6gMB8QMBDgAAAwf4Aw4AAZsEAgcHAAGiBAGiBAIHogQB8wkDogQHBwEHApsEDgEHAakEAakEBAe3BBUOBQ6pBCMHBwEOAdoEAQ4BBwEOAr4EDgAAAQcDBwfFBAQOvgQHBwIHDgABBwABBwIHzAQBzAQCB9oEAQcAAw7MBAcB4QQEB8wEBwcBFQcOvgQHBweuBRUCBwcCB8wEAcwEAswEBwHMBAEHAQcCB7cEAcUEAQcBzAQBBwEHAge+BAG+BAIHBwMHB6kEBAepBAcHAwewBK4FBAewBKcFBwKwBK4FARUCB6IEAgcHAQcBBwEOAweiBA4AAwcHBwHFBAIHBwABFQIHqQQBDgABBwEHAQcAAAEHAAMH2AX4AwEHAtgF8QMBBwHYBQQHygUHDgQHDsoFKgQHB98FFQMHB/QFBQfDBRUVFQMHDg4EBwcH2AUFBwfYBRUHAwcHBwMHB+YFAgcHAQcAAwcHygUBBwEHAdEFAgfRBQABBwIHBwIHBwIHwwUCB7wFAQcBBwACBw4BBwG1BQABvAUEBweuBQcEBweuBQ4CB7wFBAenBQcOAwe1BQ4CwwUOAwfDBf8DAcoFAQcBwwUBBwG1BQEHAQcBrgUBrgUCB6AFAwenBbcEBQegBQewBAcDpwUHBwHlCQIHBwEOAAEcAgcHAQcCBwcBBwEHAQ4CDtoEAAACDgcCFcwEAwcOBwQHBwcHAw4VtwQBDgMOBwcBHAIHBwMVKvgDARUDDgcOAir/AwEHAgcHAgcHAiMVAQ4AAQcBDgEOARUCBw4BDgEVAQcBFQEHAQ4BDgABxwMCB8cDA8cDDg4CB+oDAfEDAfEDAwcOBwUO1QMHDhUCDgcEBw7qAxUDBwcHAg4HBgcVB8cDFQ4EBw4H6gMDBw4OAw4HBwUHB9UDDg4DBw7jAwHxAwEHAALqAwcDBwfxAwIH8QMBBwEOAQcAAwcHDgIOBwEVAgfVAwEHAAUOwAMOB7cEBAcHB84DAtUDDgEHAQ4DwAMVBwAB8QMC8QMOAf8DAqIEBwGbBAObBAcVAge3BAG+BAYHBwepBAeUBAMHB6kEAgewBAKiBAcBBwEHAAACB5QEAAIHDgEHAY0EAQcBBwACB/EDAfEDAw4OBwQHB9wDDgMHBwcFBwcH1QMOAwcO3AMFBwfOAw4OBQfcAw4HFQABjQQCFRUBDgMO/wMHBQcHBwfqAwIH+AMDBwcHAwcHBwIHBwIHBwADBwf/AwIH/wMDDvEDDgMHBwcCFfgDAQcBBwEHAQcC6gMVAgebBAEHAAGbBAEHAge3BAOwBAfOAwIHvgQCBwcDB6IEHAUHmwQcBwcEBw6wBBwEBwcHxQQCBwcHBwe3BAcOB7IDAwfMBAcB0wQBBwQHxQQOxwMC0wQHAcwEAQgBBwEHAQcCDg4CBwcBBwIOmwQBBwGbBAIHBwEHAY0EBgcH+AMOBwcBBwKUBAcBmwQAAQcAAbAEBQcHBwcHBgcHDgcO+AMDBwcOBAcHBwcCDhwFBwcH+AMHAgcVBQcHBwfjAwYHB+oDBwcHBQcH8QMHIwIH+AMC+AMjAQcEB7AEB4YEAQ4CBw4DBxWGBAQOBwcHAQcBDgUHB4YEDgcCBw4BlAQAAoYEFQMHBxUDBwcOAw4HBwIHBwIHDgMHBwcBDgABBwADBwfVAwHcAwIH4wMABAcH1QOiBAIH3AMCB9UDAQcAAwfAAwcAAg65AwIHwAMEBwcHBwQHB9UDFQIHBwMHB9wDBAcHB9wDAtwDFQMHBwcCDsADAgcOAQcBBwAFBwfAAwcHAgcHAgfOAwLOAwcBzgMBhgQBBwEHAwcH8QMDBwfqAwEHAuoDBwIO4wMBBwACBwcB4wMBBwEHAeoDAwcH6gMFBwcH3AMOAwcH6gMDBwcVBQcHHMADBwIHBwQH1QMHDgQOB9UDBwEOBQfVAwcOBwIH6gMBBwKGBAcEFQfqAw4BBwEHAwcHDgQV4wMHBwEHBAcH8QMHBQcH4wMHDgEHAfgDAv8DFQIHDgEHAqIEBwADB7AEDgMHsAQHAgewBAABsAQGBwcHqQQVBwMHB8UEBgcHDrAEDg4DBwcHBRUOqQQOBwMHBwcEBw63BAcEBwcHtwQDBweNBAUHtwQHBwcCB74EAge3BAUHsAQOBwcCDrcEAQcDtwQHBwIHtwQAAQgBsQQBBwEHAb4EAQcCBwcCBwcAAbcEAQcBtwQBBwEHAAMHmwQHAQcBBwADBweGBAUHB/8DBwcEBwf4Aw4GBwcH8QMHDgIHDgUHBwcO6gMFBwcHBw4BBwQHBwcOBAcODuMDBAcHBw4CBwcEBwcHBwMHBw4FBwfVAyoHAwcH+AMEBwfxAwcCB/gDBwcH6gMcDgcOBAcOjQQOBAcOB/8DB6IEBwcHBw4HAgcHBAepBA4OAQcFBwcHmwQVAQcFogQVBxUHAgcHAgcHAwfFBA4AAQcB7wQCFeEEAw4H2gQCBxUDBw4HAgcHAgcHAQcAAcUEBgcOvgQOBw4EBwcH2gQEDgcHzAQEBwcO0wQEBwfMBB0DBw4HAg4HBQ4HvgQOFQMHBwcDBw7FBAMHB9MEAgcHAwcHBwEHAge+BAEHAQcDB8wEBwABBwEHAQ4CzgQHAdMEAQcBBwMHB9oEAwfaBAcBBwHoBAGnBQMHvAUOAcoFAQcBBwMHBwcCDgcCBwcEBweCBg4GBwftBQ4OBwMHBwcGBwf7BQcODgQHBwcHBgcH9AUODhUFBw4HBw4HBw4H5gUOFQ4CBwcDBw4HAwcHBwYOB98FFQ4OAwcOBwUHBwcH7QUGBw7fBQ4OFQUHBwcH7QUDBwcHAwfmBQ4CDg4CDokGAg4cBQcH5gUVDgQHBwcHBg4HDtgFDhwDBw4HBAcHB+YFBg4H3wUOB+cIAwcOBwMHBwcGBwfKBRwVHAUH5gUVHAcDB98FOAACBwcEiQYOBw4CDgcEBweeBg4CDgcCngYOAQcCngYOAge6BgIHswYAAcgGAwfdBg4BBwIOBwUHDtYGBwcEBwfyBgcEBwcHDgYHBwcHswYjAgcHAgcHAAIH1gYAAgfWBgIHBwAAAwfPBgcBBwIHBwEHAAIIwwYCB7wGAQgCBwcCBw4BDgIHBwEHAwezBg4BBwIHrgYBBwEOAgcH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B5YDAwcHFQIHjwMCCAcCDoEDAAKJAwgBCAEIAQgBCAEIAQgBDgQOBw7CAgIHDgMHBwcEDrsCBwcBDgMHB7sCAgcHAbsCAQcAAcICAwflAhwABQcH8QMVBwQHB+oDBwPxAxUHAQwAAQcAAYYEAweGBAcCB5QEAZQEAgcHAQcDBwcVBAcHDoYEAxUHBwIHFQMHBwcDBwfjAwYH4wMHDgcHAYYEAwcH/wMDBwcHBgcH4wMHBw4DBwfqAwMH6gMcAwf/AwcD/wMHBwEHAgcHAQgB+AMAAfgDAgcIAQcAAgfcAwHcAwAEjQQHBxUIBxXqAw4HBwcHBQcHB40EBwIHBwUHBwcO+AMFBw7/AxwOBQcHB5QEDgEcAwcOlAQBDgIHFQIHDgEHAw4HCQExAgcJAgkHAQ4CBxUEBwcHBwIHDgADBwcOBAcJBxwCHAcFDggID/MDAhUHAY0EAggOAwcHBwEOAQcAAwcOBwMHBw4BkwQCBwcBBwACB/EDAgcHAQcB6gMBhgQCB5QEAgeNBASUBAcHDgIHBwMVlAQOAwcOBwMHBwcFB40EBwccBAcOhgQcAQcCB7AEBgcHB40EDg4CB6IEAwcHlAQDmwQHBwGpBAYHogQOB6QDBwUHsAQOB5YDArAEDgEHAAHTBAEHAwfFBAcDB8UEnQMC0wQHA8wEHAcDBw7MBAQHB8wEHAIHDgMO2gQHAwcHBwMHB8wEAwcHDgMHxQQIBAcVDpsEBAcHB7AEAhwOAQcCBw4CqQQHAQ4BDgABBwMHEAkBCgIe6gMBBwEHAgoOAQcB8QMCBxUBCgHcAwEHAQ4BBwEHAQoBxwMBwAMDBw7OAwEHAdUDAAMHB8ADAgcHAgcHAQ4DHJYDDgIHBwEHAgcHAasDAQcBBwMHB4gDBAcHB4gDBAcHiAMcBQeIAw4OiAMBpAMEBwcHBwQOB4gDBwIHFQEHBAeBAw4OBwcH+gIHDg4OAwedAwcEjwMOBwcCBwcCB6sDAasDAgcOAwcHpAMGB50DBwcHgQMEB50DBwcFBwcHlgMHA6QDBwcCBwcCpAMHAQcBBwEHAAADB5YDBwSWAwcc8wICuQMHAhWdAwUHpAMHB4gDAwekAwcBBwIHDgEHAweWAwcCB48DAweIAwcBBwMO+gIHAQcBiAMBCAEHAYEDAQcBBwGWAwQHB48DDgQHDIgDDgKPAw4AAQcBlgMBlgMBDgQHBwePAwMHBwcFBwcHgQOBAwIHBwOIAwcOAogDDgQHBw76AgMHBwcCBwcDBwfzAgIHBwIHBwIHBwMV5QL6AgEHAewCA+UCBwcDB94CFQPzAgcHBQcV7AIHBwQHDuwCDgUHB+wCDgcCB/oCA/oCB8kCAgf6AgEHAgfsAgL6AgcBgQMDDgeBAwEHAgcHBQf6AgcH0AICB5YDBQ7lAg4H1wIAAgeIAwGIAwEHA4EDB9cCAgcHAQcB+gIBBwEHAQgBCAEHAd4CAQcB3gIBDgUMB9ACBwcAA9ACBwcB3gIBBwIH1wIBBwHlAgIHBwMHB/oCAwfsApYDA+wCBwcBBwIHFQMHFdACAwcH1wIFBwcHDrsCAg4HBAcHyQIOAwcHBwQHB8kCDgIHyQICyQIOAwcHyQIEBwfCArkDAgfCAgHCAgEHAgcHAgfJAgABBwEHAgfQAgPXAgcHBAcHyQIHBAcOwgIOAwcOyQIFBxW7Ag4HBAcH0AIHAwcH0AIEB8kCBw4EyQIHBwcC7AIVAQcCDvMCAQcAAYEDAxOBAwcCBwcBBwABgQMCB/oCAgcHAgf6AgGWAwEHAQcBBwEHAYEDAgcHBAeBAwf6AgGIAwADBwcHBQcHB6QDBwIHBwEHAAG5AwEHAQcCB6QDAwedAwcCB50DApYDBwEHAQcCBwcBBwEHAwcH8wIBDgMHBwcBDgIHDgEHAwcHBwMHBwcCBw4CBwcBBwEHAgcHAgcHAQcByQICB7sCAQcFBwcHpgIHAQcBBwG0AgEHAfICAasDAQcCpAMHAQcBBwEHAZYDAgfdBgGWAwMHBwcBBwIH5AYDB90GBwEHAwcHBwQHBw7XAgYHBw7JAgcHBQcOyQIHBwYHBxW0AgcHBQcHB8ICBwcHBwfCAgcHBwQHBw6tAgQHBwcHBQcHuwIHBwUHB8ICBwcDBwe7AgQHuwIHBwLJAgcAAQcB0AIBBwIH3gIBBwIH8wIBBwEHAvoCBwEHAQcBiAMBBwL6AgcBiAMECQcHCQMIBwcCCQkBCQGBAwMVBwcEDgfzAgcBBwQHBwfzAgUHB9cCDhwAAuUCBwEHAYEDAgfHAwEHAgcHAAIHwAMBzgMBBwHHAwHVAwEHAwcOzgMCBwcEBwfjAw4FCAjjAwcHAQcCBwcBBwMH3AMjAgf4AwH/AwEHAAEHAQgBBwACB/gDAgfxAwEHAQcBBwEHAQ4CDgcBDgEOAs4DBwLOAw4CBwcBBwGbBAEHAQcBBwGpBAGbBAEOAxUHjQQDBxUHAwcOBwMHBwcEDvgDBwcAAf8DAZQEAQgBCgEKAQcBFQP4Aw4HAQ4BBwIOBwMH4wMHAQcBDgIH6gMAAQcCB+oDAAHqAwEHAgfjAwEHAQcB3AMBBwEHAwcHBwEHAgfAAwHHAwMHuQMOBAcHuQMOAgcOAgfAAwMHB7IDAQ4CB7IDAAEHAQcCB6QDAqQDDgEHAQcBBwACB/EDAQcCDuMDAg4HAeoDAgcHAwcHzgMBDgMOwAMHAQ4BFQEHAQcDB7IDBwEHAQcCFaQDAwcHpAMDBwedAwOrAwcHAwcHpAMDDgcHAQcCBwcFBxyBAwcHAgedAwIHlgMEBwcHgQMBBwMHgQMOAYEDAQgAAg4HAgcVAQ4CB+UCAQcAAgfgAgEHAAEHAAABBwG7AgG9AgEHAAEHAgemAgABBwG0AgEHAgcHAAGfAgEIAQcBBwEHAQcBBwEHAQcBBwEHAQcBBwEHAAEHAAEHAQcAAQcBBwIHBwEHAAEIAQcBBwAAAAEIAAABCQABBwEJAQcAAAEHAQcAnAr/DwAAAAAAAAAAAPD/nwH/AQAAAAAAAAAAAID/Af8DAAAAAAAAAAAAwP8B/z8AAAAAAAAAAAD8/wH/PwAAAAAAAAAAAPz/jgH/AwAAAAAAAAAAAMD/Af8HAAAAAAAAAAAA4P8C//8BAAAAAAAAAID//wP///8DAAAAAADA////Av///z8GAAAAYPz///8KwP8HAAAAAAAAAOD/AwL4/wAAAAAAAAAAAP8fAv8PAAAAAAAAAAAA8P+aAQD//wMAAAAAAMD//wAC4P///x8AAAD4////BwEA////HwAAAPj///8AAcD///8/AAAA/P///wMB/v///w8AAADw////fwL/////HwAAAPj/////Av///38AAAAAAP7///8B/////wMAAADA/////wH///8PAAAAAADw////Af8fAAAAAAAAAAAA+P8B/v//AAAAAAAAAP//fwH/fwAAAAAAAAAAAP7/Af//DwAAAAAAAADw//8B/x8AAAAAAAAAAAD4/wH//wAAAAAAAAAAAP//Av8HAAAAAAAAAAAA4P+dAQDA//8HAAAA4P//AwADAAD8/x8AAAD4/z8AAAIAgP//DwAAAPD//wEADQDg//9/AAAA/v//BwABAP7//z8AAAD8//9/AAEA/////wEAgP////8AAf//////AAAA//////8D/wcAAAAAAAAAAADg/wf/AQAAAAAAAAAAAID/1wEfAAD8DwAAAPA/AAD4CwEAAP//AQCA//8AAIABGAAA+P//////HwAAGAEPAMD/////////AwDwAQAA/P//AwDA//8/AAAB4H8OAAAAAAAAAHD+BwF8/o///38A/v//8X8+bQAAAAAAgP8BAAAAAAAGAAAAAAAA/wAAAAAAAAMAAAAAAID/AQAAAAAADgAAAAD4AwDAHwAAAAACAAAAAP4DAMB/AAAAABoAAAAAAMD/AwAAAAAACv//BwAA/v9/AADg//8F//8BAPj///8fAID//wH/AACA//////8BAAD/AfAfAID//////wEA+A8BfwAA+P//////HwAA/gEAcP7/HwAAAPj/fw4AYwAAAAAA8P8PAAAAAAADAAAAAADw/w8AAAAAAAIAAAAAAPz/PwAAAAAAAgAAAPz//////z8AAAABAAAAAAD8/z8AAAAAAAIAAAD////D////AAAAAgAAAPz/fwD+/z8AAAAHAAAAgP8DAMD/AQAAAAIAAMD//w8A8P//AwAAEgD4//8fAAAA+P//HwAFgP///wAAAAAA////AQP///8/AAA8AAD8////A///PwAA4P8HAAD8//8C////AwDw/w8AwP///wEAAAAAgP///wEAAAAAAf//PwAAAAAAAAD8//8C4OH/HwAAAAAA+P+HBwEAxv8PAAAAAADw/2MAAQAA/v8AAAAAAP9/AAABAADw/wEAAACA/w8AAAEAAPx/AAAAAAD+PwAAAgAA+H8AAAAAAP4fAABXAAAA/P//////PwAAAAMAAAD/////////AAAAAwAA4P////////8HAAACAADg////AP///wcAAAMAAP///wcA4P///wAAAgDgP+ADAAAAwAf8BwAGAP////8MADD/////AAPA////PwAAAPz///8DAvj/////gf+B/////x8DAAAA8P//vf//DwAAAAkCxv8AAAAAAAAA/2NAAgAA/x8AAAAAAPj/AAABACD/BwAAAAAA4P8EAAEAmP8BAAAAAACA/xkAAQAA/h8AAAAAAPh/AABoAJx/AAAAAAAAAP45AAEAMP8DAAAAAADA/wwA";
  }
});

// src/nav/donnees/neige.js
var neige_exports = {};
__export(neige_exports, {
  default: () => neige_default
});
var neige_default;
var init_neige = __esm({
  "src/nav/donnees/neige.js"() {
    neige_default = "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iQYEB/sFB70IA4IGDg4DBwf7BQYHBwftBQ4OAgeQBgQHB4IGHAEHAZ4GApcGHAIHDgIHBwEOAQ4CBwcCBwcFBwcHswYVAgcHBA6sBgcOAwcHBwcHB54GFQcHBwMHBwcFBwezBgcHAwcHBwUHB6wGBw4EBwcHBwcHBweXBgcODgUHDgcHHAQHBwezBgUHB54GDgcEBwcHIwIOpQYDFQcHBAcOBwcFFQeXBg4OAwcHBwMOB7MGBgcHDpAGDgcDBwcHBQcHB5cGBwMHB54GBQcHlwYODgQHB6wGFQUHB6UGFRUCB88GBAfIBhUVBAfWBgcOAg4HAw4H3QYBBwIHDgMO8gYOAQcCgAcOAgcHAgcHBAcHjgcOBAcHhwdGAgeHBwACB80HAwccqgcBHAUHzQcOFQcDB+kHBwUOBwfNBwcBqgcFBwcHxgcHAgcHBAfNBw4HAQcABAfGBwccAgfiBwEHAg4HAwfUBw4AAAUHB80HBwcC1AcOAQcAAwfGBwcAAgjIBwIHwQcBCAIHBwIHDgEOAgcHAQcDB7gHDgEHAgezBwEHAQ4CBwcBBwIHswcCBwcCB+IHAQcDCQeFCAIHhQgBBwMHB4wIAgcHAgeFCAGhCAIcjAgDBweoCAUHBweaCAcEBwcOkwgEBweoCBUEBwcHjAgFBwcHqAgVAQcBBwMcoQgOAgsVAgdGARUErwgODg4BDgMVFaEIAQ4BFQEVAxWaCA4BHAEHBJMIFQ4/BAcHBw4FBwcHDpMIAgcOBgcHBwf+Bw4DBweTCAIHBwEHAQcBBwEOA+AIDhUBFQEVAQcBFQQH2QgcBwMHBwcCBwcEBwcHwgkDBwcHAQcDBwcHAwcHDgIHFQQHBwcHAwcHBwMHDgcFBwcHBwcEBwcHDgMHDgcFBwcHBwcFBwcHDooJAwcOBwQHBweYCQYHBweDCQ4HAgcOBAcH/AgOCAcHBwf1CAcOFQMHBwcJBwcH7ggVBw4OBwIHDgMHB58JBAefCQcOAwcOrQkEBwefCQ4DBwcHAg6fCQIHBwIHrQkCB6YJAQcBBwINrQkBIgMOFSMBBwMOBwcBIgEHAwccDgIHBwIHigkBBwEOAg4HAAAABg4OB70IFQcDBwcOBAcHBwcDBwcHAwfZCAcCBw4CBwcBBwEHAwcOvQgBHAIHvQgBBwEHAgcHAQcBBwACoQgHAwcHkwgBBwAAAQ4CDgcCCAcCCQcBCAEHAQcBBwIHgAgCCAcBBwEHARwCB4UIAQcBDwEcAQcBCAEPAh4JAQcBCAEIAQgBBwEHAQcAAwe6BxACB8EHAQcBBwEHAQkCpQcVAQcBzQcBBwIHBwMVowcHAgcVAQ4EDgexBw4CBxwBBwMOB6oHAQcBBwKqBwcBDgYHBwecBxUOAwcHBwcHBweOBwcODgIHBwYHBweVBw4OBAcHB6oHBAcHB6MHAwcHFQEHAg4HBA4OB4cHBAcHBwcDBwcHAgcqAwcOBwUHBwcHlQcGBw4HhwcVDgQHBweqBwIHDgMHDo4HAxUqDgEHARUDBwcOAxUHowcBBwQHBweABwcHBweABxUOBwQHDg6xBwQODoAHFQMHBwcEDgcOnAcEBw4HFQQHBwcxCg4HDg6JBwkXBwcOAQcFBwcHFfIGDA4HBwcO8gYHFwkJCQkDBxwHBBUHBwcABocHHgcJCQkFDgcOuAcVAwcOBwQHBwcOBQ4OqgcVIwIHBwMHBw4CDhUEDrEHIw4CFRwHBw4HB7EHDg4BFQACDgcExgcOFQ4B1AcBBwEHAfcHBA4HBwcEBwcHDgMHDgcEBwcHDgUHBwfwBxwFBw4HBw4GBwcHFc0HHAcO4gcOEAcOBwMHBwcC/gccAgcOAQ4FDiO4BxUHAQ4EDrgHMQ4AAQcBBwAGB8YHBw4HBwIH4gcB4gcBBwEHAgfNBwLNBw4CBw4CBwcBBwEHAAMHvwcOAQ4BBwHiBwIH4gcB6QcCB5cIAgehCAIHmggCBwcCBwcBDgIHBwEHAgcHAgfyBwEHAQgBCAACCNsHAgcjAQgBCgACD78HARABCAABBwEJAQkCB6oHAc0HARwB4gcBBwIHBwLNBw4B1AcFBwcHuAcVAQcEBwcHBwUOB7gHBw4DBw4HBAcHB80HBgcHsQcODgcEBwcHBwQHB7EHDgMHB7gHAbEHAAMV4gcxAAMOBwcB0g8FBwcHBwcEDgfbBxUDBw4HBgcHDg4HxgcDDg7UBwMHBwcEBwcHBwQHDgcHBAcHDukHBBXNBw4OBAcHBwcCDgcEFQe/Bw4GBwcHBwe/BwMOBw4EBw4HuAcDBwcHAAEHARUB6QcBBwAFCRcHBwcFFwcHBwcEBwcjBwcqB44HBw4VBwQIBw4HAwkHCQIHBwEJAhUHAQcDowcVHAAAAwcOBwMOBw4DFZUHBwMHHAcBHAEOAAADBwcHAgcqAwcHBwIHBwMHDgcFBwcHBwcFDgcH8gYOAQcDBw4HBAcHB+QGBA7kBg4jAgcHAgcHAg4HBIAHDg4HAgcOAwcO+QYHDgcH6wYHBxUEBwcHBwQO+QYHKgMHBw4CB/kGAwcHBwQOB5UHBwMHDgcCBwcGBw4H8gYHDgMHBwcCBwcGBwfyBg4OBwIHjgcDB4cHBwACDpwHAaMHAZwHAgcHAwcHqgcBDgIOqgcCFQcBBwEHAgcHAQgAAgecBwAEqgcHB/UIBQejBwcHBwEHAQcBBwEHAb8HA8YHrQkHAAIHuAcBBwAB3QcDB+QHFQACB/4HAAIHDgIV/gcBBwACBwcCCfAHAQoAAQcBDgQHBw7NBwQOBwfGBwEOAwfGBxUDBwcHAwfGBwcHBwcHuAcVFQ4DBwfiBwMHBwcGDge4BxUOBwQHBwfGBwYHB8YHFQ4HAQcB2wcCBxUBBwEjAukHHAEHAAIHFQMVB9sHAQcDBw4HBAcHBxwEDrgHFQcCBw4CBwcEFfcHDg4AAgcHAvcHHAIc1AcDkwgVBwEOAqEIMQAHDgcOFdQHHBwDBxUOBQcHBwfpBwcOB+IHBxUcIwMHDgcFBwcHBwcGBwcH6QccIwQHDgcOAwcHBwMHB5oIBQcHBwcHAw4HBwMc2wcVAwcVBwUHDgeaCBUDFQeTCAAEBwcOhQgFBwcHhQgVAwcHBwEOBQcH9wcVFQMHjAg4Bw73BwcVHAcOAQ4CrwgVAgcVAwcOBwMVvQgOAQcEBwcHDgMHBw4DBwcHBQ4OkwgHHAMHBwcEBwcHBwMHDgcFBwcHB9kIBA4HywgVAQcCBwcEB8QIFRUD2QgVIwADBweYCQMHBwcEBweKCRUEBwcHBwYHBwf1CBUVAgcOAwcHgwkFB4MJBw4OBQcHigkODgIHmAkCmAkOAQcCBwcCBwcAAgeYCQEHAgcHAgeRCQEHAgcHAwcHBwIHBwAAAweDCQcBgwkFBwfuCAcVAwfuCBwEB/wIBwcDB/wIBwEHAYoJAgcHBAeKCQ4OAQcBBwKtCQcABQe0CQfBDSMEB60JBwcFBwemCQcOBA6mCQfWDQEHAgemCQACB8IJAgcOAgcPAwkIDgG7CQIHBwEIBAgIB5MJAQcBBwIIkQkDCJMJBwMHB5EJAQcCpgkOAwcHrQkAAgemCQQHBwetCQgHBwemCRUHBw4HBwcHB7QJBw4DBwcHBQcVyQkHDgUHBwcHpgkDBwcHCAcOB6YJDgcOFQUHBwcH1wkDBwcHBQe0CQcOFQAAAQ4C3gkHAgcOAwcOBwQOBz/1CAQHDgcHBAcOBw4EFQ6tCRwCByoDByMHBA4HDgcBBwcz/AgcFRAeHgEgAhnlCQUHDg4HBwIcBwMOrQkqAg4OBpkJFggIHBwCBwcAAAUHBwfJCSMABgcOBwetCSMFBwcHBzEDBxU/AwcOBwUHBwcHuwkGDge7CQ4cHAMHFQ4CBw4DyQkcHAIOwhcCDhUBkQkCFd4JAgfzCQAAAgeBCgABDgKkCg4BBwMOiAoOAw4HFQIV8wkDBw4HAhUcARUEBw4OjwoCDg4BDgcOFQflCQ4VFQEVBAcOB4gKAQ4BFQQHDgfeCQcOB8kJFRUVIwIVBwGPCgTeCSojBwMHHA4EBxUOBwIjBwEHBw45yQkVFgcjAQ4AAwccBwMcBzEECgreCVQBFQHzCQMHDgcEBwcHBwcOB7YJKgcjOAMHDgcEBwcHBwYOB/MJKg4cAgccAQcEMcIJOBUCI5YKAbIKAQcCBw4EDo8KFQcABg4HDoEKBxUDBw4HAwcHBwcODvMJBxUODgIHDgQHBweWCgYHBwcHlgoOAgcHBgcHiAoODg4BDgMOlgoHAAKkCgcCB40LAQcAA5sLFQcBBwEHAAIH5gwCDtgMAgcOAgcOBQcHB+0MMQMO5gwjAweJDRUCB5cNAQcDBw4HAQcBzw0DB8ENBwMHB7MNAQ4Cug0OAQ4DrA0HBwEHAgfIDQABwQ0GB8ENBw4OBwMH3Q0HAwfWDQcDB88NBwQHzw0OBwMHB9YNAgcOAwfWDQ4DBwfWDQIHBwEHA90NBwcAAQcD+w0HDgEIAgcOAbUOAhIHAQsBzQ4AAb8OARwCBwcDBw4HAw6/DgcCDg4EBwe4DhUCBwcCuA4HAwcHqg4EBwcHnA4FBw6VDg4OAwcHDgcHBwcOhw4OFQIHBwQHBwcVBQ4HFfkNFQMHDgcFBwcHB44OBQ6ADhUHBwQHDhUjBAcHDgcCBwcCBwcDBw4HBAcHBwcCDo4OAwcVBwUHDgcHgA4DFQecDgEHBgcOCQkeHgMHHAcDHAf5DQQHCR4eAwceHgIcHgMHHAcFHAfWDSMOAQcCBxcAAwf5DSoCI+QNAAQHHA4HAxwOBwEOAhXPDQACDhwBHAMHFQcEBw4HBwQVB8gNDgEcAwcVBwQHDgfWDQgOBzGCDQcHFQcBHAIHMQMxpQ0OAQ4BFQIHDgADFQ4HARUEpQ0OFQcDDgcOAbMNAgcHAQ4BDgAAAQ4CFQcBBwEHAQcABQ4Hlw0VIwMHDgcEBwcOBwgHBwcH+wwVFQ4CDgcGBw4Hgg0HHAUHBwcH+wwDDgcOBAelDQcHAgcOASMCDpcNAQcABRUHiQ0VBwEHAxUWKwMHDgcFDgfmDA4VAhUrAwdGBwVGBwfRDCMBKgIKCgExARgBFQEOBAcOFQ4BBwAFBwcHDrwMBgcOwwwHHBUEBwf7DPMJBQcHBwcOBQ4H0QwVFQUHDgcOHAIHDgLmDBUBBwEOAQcDBxzmDAMHDgcEBwcH2AwGDg4OvAwOBwQHBwcjBAcHB9EMAgcHBgcHBwe8DBwDBwcHBA68DAcVAwcHtQwCBw4DBwcOAwcOFQMHDg4BGQISygwBCwIOwwwAAw4HrgwBDgIQvAwAARwFHA4HBwcCCxwCBxsAAxUHBwEHAgeSDAIHBwIODgMHDj8CDgcBKgQHBw4OAgcHAwcVBwL2CwcAARUCBw4CDgcBHAMHFSMDFQe3CwIHHAMHDgcCBwcCBw4CDgcBFQIHogsBFAABGwEcAQ4BGwIODgIHBwMHByMB6goCFQcBDgEVAgcHAQcCBw4DBxWrCgEVAgcHAgcHBA4HHIgKAwcHBwEOAw4HBwIHBwQHBwePCgMHBwcEDhzlCQcBBwMH+gkHAgcHAQcBBwIH8wkDBw7lCQIHBwIVBwEHAg7lCQHsCQEHAgfeCQEHAwfeCQcEBwfQCQcAAdcJBA4OuwkOBAcHDrsJBAcHuwkHAwcHuwkDwgkH+gkBBwAEB7sJBxwDB+UJFQcHB8kJDhUVDgMHgQoOBwcH3gkVBwcHAQcCgQoOAwcHnQoGBwgIjwoODgEHAgerCgGtCgEHAgcIAQgBDgMOB6sKAQkDBwcIAQcBBwACBxUBFQEVAQcAAgfzCQMHB+UJAwcH3gkGBxUHwgkHBwUVBwcMwgkBHAEVAwcHCwLQCQcAAAEHAQcDBwcHBwcHBwetCRwVAwcH0AkIBwcHB58JHA4HAw4HBwIHwgkFBwfCCQcVAgcHBAcHuwkVAwcHBwYHHJgJBw4OBQcOBxWmCQQOBxUHAwcOBwQHBwcHAhWmCQMHFQcEBw4HBwMHDgcCtAkHAgcOBAcHB5gJAwcHnwkEBw4OBwYODgf1CAcVAAYVB+4IBw4OAwcVBwIHDgEHBQ7nCA4OFQEHAAMHBxUBBwMVBwcCDhUBuwkEBwcHDgMHBxUEBw4HBwQVB7QJIwEcBAcVBwcFBw4HB94JBA4HwgkjAAUHBwcHDgUOBwemCSMCBxwFBw4HBwcEBw4HtAkEFRWfCQ4DBw4HBQcHBwcVAw4H+gkDBw4OBAcHBwcDBwfsCQMHBwcB7AkCBwcBBwADBw4HBQ4H3gkVDgQHDgcHBQcHBwcHBg4HB8IJIw4AAwcVBwUHDgcHyQkFFQfJCQ4VAwccBwQHFQcHBQcHBwcHBgcOBw6tCRUDFdAJDgMHDgcDBwcHAAIHDgIHBwEOAwcH0AkBBwAEDskJBwcFBwcHB9AJBwcHB7QJBxUHAwcV7AkEBwcHrQkEBwfCCRUFBwe7CRUHAAQHyQkHIwUOHKYJIwcBBwLlCQcAAQcAAQ4AAAIHDgEOAt4JBwABBwAAAAAFDskJBwcHAQcC0AkHAd4JAgfsCQIH5QkBBwIHDgMHB9cJAwfXCQcAAQcBBwEHAwfeCRUC3gkVBAcH7AkOAwfsCQ4E7AkHBw4EB5YKBw4DDgfzCQIOlgoEBwfsCSMDBw6BCgQHBw7zCQMHBwcEBweICgcEBwcHBwQHB/MJBwYHBw7eCQcHBAcHBwcFBwflCQcVBwcHB94JBwcHAwcHBwUJB94JBwcBBwPlCQ4OBQkHB+UJBwAGBwcHyQkHBwMHBwcGBwcHuwkOBwMHCA4CDskJAQ4DDrQJBwADBwetCQIHBwMHB58JAQcAAQcBBwAAAQcAAAIHpgkCBw4HBwcH9wgVDg4CHA4DBwcOAwefCRUBDgAEBw4HigkDBxUHBA4HB/wIBgcHBw7uCBUHBwf8CA4HBwcEBwcHkQkGBwf8CAcOBwEHBAf8CA4VAooJBwEHARUDBwcVAQcEBwcHFQUHBxz8CAcDBw4HBAcOB/wIBA4HkQkHAxUHFQMHFQcEFQf1CCoDBxUqAhUHBQcHBwfnCAUHBweKCQ4ABAcVB9kIA4oJDhUBBwEVAwcVDgIOHAACBxUFDgfSCBUVATEBBwLnCBUDCg6YCQExAw4VDgcHCAgO0wgIHQMVBwcGBw7SCAgdFgQQ0ggHHQEOAtoIHQEVBAcVBw4GFQfgCAcHDgEHARUFBw4HB70IBhUHvQgVDhUBHAEcAgcVBg4HvQgOFQ4AAQ4GDge2CBUOFQMHDgcEBwcHBwYOB7YIDhUcBAcODhUEBwcHBwUHB7YIFRwFBwcHBwcEDg6vCBwDBwcHBQ4HDhW9CAMHDgcDBwcHAg7ZCAMHDgcDDge9CAABxAgDB7YIFQEHAAQHDr0IFQUHB70IFRUDBw4HBwcHBwehCBUVBg4HFaEIFQ4DBwcHBAcHDsQIBAfECA4OAgcHAwcHFQEHAgfECAUHFQcOkwgCvQgVAQcCBwcDDggIBQ4HoQgHDgEIAggHAgfSCAIHywgB4AgBDgQHywgHHAEHAQcAAAIH7ggCB+cIAwcHBwMHBw4DBwfgCAMHB8sIA9IIDgcEB8QIBwcC0ggVAQcCBwcCBwcBDgEOAQ4DBwcHAgcHAQcBBwAEBw4HjAgEBweaCAcCBwcDB5MIBwGaCAUOB4UIBwcABAcHB5oIBg7+BwcHBwcCBw4CDv4HAQcB8AcCB4UIAQcDBwfwBwMHB/AHAwcH6QcC9wcOAwcH4gcCB/AHAQcAAQcCB4wIAYwIAgcOAQ4BmggAAgcOAg73BwMHBw4BBwEOAQcBFQQHDs0HIwMHBwcCBwcEBwcHFQMHBw4EBwcHBwQHBwf3BwMHDgcGBwcHBwfGBwcHBwcOvwcVBwMHDgcFBwcH1AccBgcH1AcHFQcABA7NBxUVAg4VAuIHFQEVAAHiBwEHAAIj1AcBBwEHAw4OxgcCDgcFDgcO2wcHAwcOBwQHBwcHBA4H1AcHAwcOBwIHBwMVvwcHBAcHDgcDFQcOAxUOFQIIHAMHFQ4FDhUHB4AHAg4HAxUOBwEVAAQHBwcHAg4HAg4HAgcOAg4HAxW4Bw4DBw4HAwcHBwIOqgcDBwcHAgcHAwcOBwMOBwcDFY4HBwMHDgcDBwcHAQcBDgABBwEOBBUOjgcOBAcOBwcGBwcHB4cHHAcOB4cHBwcOBwMHDgcEBwcHBwUOB4AHDg4DBw4HBAcHBwcFDgf5Bg4OAgcOAwcHBwQHB/kGDgIHBwQHB/kGBwIHBwYV5AYHBwffBQIHDgIHBwIHBwUHCA4I1gYDBwcPBAcHB9YGAwcHDgUHBwfIBgcBBwMHBwcEDsEGBxUBBwTBBgcHDgIHBwEHAQcBBwEHAeQGAAMHB+sGAQcCB+QGAQcAAQcBDgIOBwHPBgIHBwEHAAIHwQYBBwIHswYBugYCBwcCBw4DBweeBgMHB5cGAQcAAawGAgezBgGzBgQOBweXBgEHAQcCBwcCB5cGAweXBgcDBw6JBgIHkAYDBweCBgEHAgf9BQIHBwABggYAASMEDgcO4AUCDu0FAwcHBwIHBwABBwEHAQcBFQEHAwcHBwMHBw4DBw4HAgcOAacFAwcOBwMHBwcCDosFAQcCBw4BhQUBDgEHAg4HAAIHBwGEBQEHAgenBQMV4QQqAQcBDgQc7wQVHAMHHA4ECw4HDgEHBO8EFQ4HAAIOIwEHAQsBBwEHAgcOAw72BAcAAhXoBAEHAAMHB9oEAQcDBweEBQMHBwcFBwf2BDgVBAcHBwcFBwcHmQUVBA4HB+YFAwcHBwMHB+YFAwcHBwUHB9gFBw4DBwcHBQcHB8oFDgIHBwUHygUOFQcB7QUCBwcDggYcDgPtBSoOAggHAQcCBw4BBwEcAgcHAQcCDuYFAg7fBQEHBQcOygUHIwIO9AUBDgH0BQADB4IGDgQH+wUqBwABpQYBBwGrCgEHAQcB8gYAAwcH5AYCB+QGAgcHAwcH5AYD6warAwcCB90GAgfdBgHdBgEHAgfPBgEHAgcOAQcCB7oGAQcAAAABFQEHAQcCCQcBBwEHAAMHIwcEDhUHHAEOBAcHDiMABA4cB6sFAwcOFQMODgcBDgMVBw4BBwUHDgcHnQUEBwcHBwEOAQcAARUBBwMOKisBKgMHMh0FDhUPBxYBDgIKFQEdAe8EBA8ICA8AAwcIDgMIBwgBDgEQARABCwMHDgcCBw4DBwcHAQcCEBcBDgEcAgcVAhXxAwEKAAEJAfMDAgcOAwcHBwH4AwEHAQcB/wMBBwMHBwcDBwcOAgcHAwfjAwcB6gMCB84DAQcAAQcCB8cDAAEHAgcHAgcHAAABIwELAQcBBwMHBwcBDgEOAQ4CFQcEBwfXAgcB8wIEBwcHBwIHDgIODgEOAQ4D8wIODgIHgQMCB/oCAQcBBwIHBwEHAQcCB5YDAgeRAwMHigMJBAeBAwkJAp0DDgIHqwMCDqQDAAQHB5YDFQMHlgMVAqsDBwGyAwHjAwADHAevBAEHAg4HAQcBBwABBwABEgESAQsBCQABBwACB+MDAwfqAwcAAAEHAeoDAAACByMB8QMCBwcCBw4DBwcVAw7OAwcCBwcEDscDDgcAAtwDBwQHBwcHBQ7AAwcV5QICDgcEBw65Aw4FBwcHwAMOAg4HBQfHAwcH0AIEBweyAw4AAQcBBwEOAg4OAQcBBwEOAwcHnQMBnQMBBwAAAgeWAwMHnQMOAgekAwEHAaQDAQcCB7IDBQcICAilAwQHCAilAwIHrAMCB6QDAwedAwcDpAMHBwEHAQcBBwEHAAEOAkbyAgIxFQEVATEBKgEfAQcBFQIHDgEHAQcAAQcBCwMHB9ACAQcC0AIOAAMH0AIHAwfYAgcCBwcFBwfCAgcHBAcHB8ICBAcHuwIOBQcHDge0AgMHuwIHBgcHB6YCBw4CB8ICBAcHB60CBgcHrQIHDuMDBQcHpgIVFQEHBwcHwgIHBw6yAwHeAgPXAgcHAgfeAgHsAgEHAeUCAgflAgEHAgfsAgABBwAABAcIiAMOAg8PBAkJB4gDAgcHAQgAAQcDBweBAwQHgQMHDgIHjwMEB4EDBwcAAgeqAwEKAaQDAwcHzgMCB84DAc4DAQcDB8cDBwHOAwAEBwe5AwcCB8ADAs4DBwQHBw65AwMHBwcEDgcOwAMDBw4HAwcHBwMOsgMVAwcHDgQOB48DIwcHB50DBw4HDgIHBwMHwAMHAwcOqwMFBwerAwcOBgekAwcHBw4DB7IDDgIHuQMDuQMHBwAAAge5AwAECAcHswMDDqsDBwABswMBCAEIAQgBCAEIAQ4FDgfzAgcPAwgODgMHBw4HDgcH3gIHBwcBBwEHAwfsAgcD7AIH8wICBwcD8wIODgABDgUHB/oCDg4FBwcHDuwCBQcH+gIHBwQHDgcHBBUH7AIHAQcBBwMH8wIHAwcH5QIAAQcAAwcHgQMFBw7zAg4HAwyBAw4AAAGIAwKBAwcCBwcBBwOBA4gDBwIH8wICDuUCAgcOAwcHBwIHDgMHBwcEBwfXAhUCB+wCBNcCFQ4HBgcHB94CBw4CBwcEB+UCB5YDAwcH8wIFB/MCB5YDFQPzAgcHAwfzAqsDAQcB8wIBBwHsAgIH5QIABQcH3gIHuQMEB94CBw4EBwfXAg4CB94CBAcH3gIHBAcHB+wCAwcHBwQHB+UCDgMHB/oCBwcH1wIHBwcHBQcHBwcHBA4O0AIHAgcHBAcHB9ACAgcHAgfQAgEHAAAFCQkHBwkFCQgHB8sCAwgOyQICCQkBCQHLAgMHBwcCB9YCAQcAAdcCAQcB0AICjwMHAgcHBBX6Ag4HBAcOB4EDBAcHB5YDBQfzAgcHHAIHBwIOnQMCB50DAweWAw4FBweIAwcHAo8DBwGdAwMHqwOkAwMHyAYOA6sDB5YDAAABBwGyAwMHB7IDBAcHpAMHBAerAwcHArIDBwUHwAMHBxUBBwMH1QMVAw7VAwcCBwcDDgfHAwIHBwIHxwMAAQcBCgLAAw4BzgMBBwIOBwEHAQcBCgGrAwIHxwMBBwHAAwHAAwEHAQ4DFZYDDgEHAgcHAasDAQcBBwMHB4gDBQcHjwMOBwQHjwMOBwKkAw4EBwcHBwQOB5YDFQIHFQQHB48DMQQHDogDDgYHBwf6AhUHAQcDB5YDDgKWAwcCBwcDB6QDBwABBwUHBwedAwcFB5YDBweBAwQHnQMHgQMBpAMDBwePAwACB5YDAasDAgerAwGyAwQHqwMO7AIEBwedAwcEBweWAwcDB50DBwGkAwMODgcDBwePAwIHBwQHB4EDBwIHBwIHgQMCBw4BBwEHAQcAA+UCDgcBBwIHBwHzAgABBwEHAfoCBAcH8wIOBAcM7AIOAvMCDgABBwH6AgGBAwEOBAcHB/oCBAcHBwcFBw7sAgePAwMHBwcCBwcEB+UCDg4C8wIOARUEBwcHBwHzAgIHBwIHBwIHBwEHAwfeAogDA94CBwcDB9cCIwHXAgUHB/oCB94CBwcHB+wCBwfeAgMHB/oCAwcH7AIEB+wCB+wCAgfsAgIH7AIC7AIOAfoCAQcAAfoCAwcH8wICB/MCAfMCAQcABPoCDgcHA4gDB/MCAQcBBwGBAwEHAQcBCAEHAeUCAQcB8wIBDgUMB+UCBwcAA+UCBwcCB+wCAfMCAQcCB+wCAQcB+gIDBwcHBAcHB4EDAwcHiAMDB/oC+gID+gIHBwEHAgcOBAcHDt4CAgcHBAcHBw4CDgcEBwfXAg4DBwcHBAcHB9ACAQcCB9ACAtACDgYHB9ACB/MCBwMH1wIHAtcCBwEHAgfsAgEHAQcBBwAB3gIAAgfQAgUHB8ICBwcFBw7CAgcHBQcHyQIHBwUHB8ICBxUEB8kCBw4FBwfCAgcHBgfQAgcOBwcB7AIBDgEOAw7sAgcBBwABgQMDE/MCBwIHBwEHAAIH7AIBBwHsAgIHBwIH3gIB+gIBBwEHAQcBBwHlAgIHBwUH5QIHB/MCAewCAQcEBwcHBwMO+gLlAgIHBwEHAAUHDuUCB9cCAwcH7AICB+wCAuwCBwEHAQcDBwfXAgEHAtcCIwABDgQHBweBAwEHAgcOAgcHAwcHBwIHDgIHBwIHBwIcyQIDBw4HAQ4CBw4CBwcCB7sCAQcDBwetAgEHAQcEB6YCBwcAAQcB8gICB6QDAasDAQcBBwEHAZYDAgezBgGWAwMHBwcBBwIHugYDB7MGBwIHBwMHBwcGBwcHB9ACBwMHBwcDBwfQAgUHB8kCBw4CB9ACBgcHwgIHBwcFBwfQAgfOAwIH1wIB1wIC1wLHAwEHAQcBBwEHA7QCB84DAQcAAQcBBwEHAQcBBwAAAQcBBwIH8wIBBwEHAuUCBwQJBwcJAwgHBwIJCQEJAfoCAxUHBwQOB+wCBwEHBAcHB+wCBQcH0AIOFQAC3gIHAQcB8wICB6QDAgfrBgEHAQcDlgMHBwEHAZ0DAasDAAIHBwMHxwMOAgfHAwEHAALOAwcBBwPVAwcOAQcBBwEHAQcBBwEHAQ4DBwcHAQcCBw4BBwEHAQcBBwKPA/EDAgeWAwIHnQMDB48DBwKkAw4BBwEIAQcBBwEIAQcBBwHOAwG5AwEOAw4HwAMDBw4HAwcHBwUHB6sDBwcAAbIDAscDBwIHuQMAAQ4BDgEHAg4HAgeyAwEHAAIHwAMDB7kDBwABwAMBBwIHuQMBBwEHAbIDAQcBBwMHBwcBBwIHlgMBnQMDB48DDgKdAw4BBwGkAwEHAQcCB48DAgcHAgeIAwACB/gDAQcBBwIHBwEOAg7jAwEHAgfxAwEHAwcH3AMBBwIH1QMBBwEOAgcHAgfAAwIVqwMFBwcOnQMVBAcHFasDAg4HAgcHBQcxiAMHBwIHDgMHB6sDAQcCBwcCB50DBAcHB4gDAQcDB4gDFQMHgQMOAgeIAwEPAQcBiAMAAgf6AgEHAgcHAQcAAeUCAQcAAAEHAdACAdICAQcAAQcCB7sCAAAAAQcAAQgBBwEHAQcBBwEHAQcBBwEHAQcBBwEHAQ4BDgEHAQcAAQcBBwABBwEHAAABCAEHAgcHAQgBBwEHAAIHBwAAAAEHAAABCQABBwEJAQcA/AsAgP///wEABQD8////PwAHgP//////AQPw//////8PCPj//////x9vPwAAPAAA/AMDAMD/AwDAAwAA+P8fAAAFAADA/wMAAAIAwP///wMAAwD8/8P/PwADgP//////AQHg/wMAwP8HAv//PwD8//8B//8BAID//wL/fwAAAP7/Av//AQCA//93//8AAAD//wH/DwAAAPD/Cf8/AAAA/P8EfwAAAAAA/grgDwAAAPAHA/8/AAAA/P8D/wEAAACA/wIfAAAAAAD4Av8HAAAA4P8B/z8AAAD8/wP/AQAAAID/Av8PAAAA8P8B/wMAAADA/4UB////AP///wP//x8A+P//Av//HwD4//8D////gf///wT//x8A+P//A/7/AwDA/38CAP//AP//AAIAgAMAwAEAAQDg/wD/BwABgH8AAAD+AQIA/A8A8D8ABAAA4P8HAAACAACA/wEAABYfAAAAAAD4AgcAAAAAAOADfwAAAAAA/gH/AQAAAID/0AH0//////8vAgD+////fwABAPj///8fAAIA4P///wcAAQDA////AwABAAD4/x8AAAEAAPj/HwAAAwAAgP8BAAABAADg/wcAAAMAAAB+AAAApgEAwP///wMAAwAA+P8fAAAHAADg/wcAAAMAAID/AQAAAQAA4P8HAAAEAAAA/wAAAA==";
  }
});

// src/nav/donnees/aube.js
var aube_exports = {};
__export(aube_exports, {
  default: () => aube_default
});
var aube_default;
var init_aube = __esm({
  "src/nav/donnees/aube.js"() {
    aube_default = "5RwcDP8C4QKGIgJonwYAAh0DIogBBCD/BgmEAfYSBgDZAwMemQQAXNgFCB7HAwECFgMGYgAUOgEM4AEBCGQIFp0CAyShAQIglwcCPLMIAQqWAQVC5gUQ+wXkAgoALQ0qyAEICM0BBATZAQkOsAIGCLECBhrGAQcw7wUCAj8ICGIPFC0EBJcCDg6XAQcYWwYQwAUFAjAFTPwFDAD/AQ0cqgYGBlUIBEELEAsIANwBAgIGAhh+AwI6BwKSAQ4mvwEHBEoJCKEBCAyXAQMUAwoSEwsIDAgCCwgGAAsQHgoSOQECBAECFAUgnQEGAGILApcBACKjBRAa9wMNDiMOBukDADCJAgUKJAgGsAIPAjwCDsIDEOcF4AQGBqICCAgQBRj3AgoI0QEAGu0BAQIRAxZQBwodDAyhAwUWLQAQ+AIGDD8FBLcBBgKCAQcCawYGdQkSuwEGBokBBAZGCRLGAQIEhgIDIqoGBgJlCB7hAwUO7AMJHtoFCgqJAwgI2wENCMIDCAhxBAQiCwqkAg4WvgIADBsHCEkHDLUBBghNAgABBBYFBQgACgYADQQACgIAAAYACQIABggAAxQABBx5BQoaDhCvAgkKkgEGBIMCCwiBARAKaQMEZwMG+wEAAlEEFPkDBArfAgAIowEJGvEBAQgZDBDAAwAKKQsKKAAOugEDCjsS/wXsDQwMswQEBJcBDQTgAg4I8QEDJtUECRKhAQoKZwkSsAEEAgsIDDEFCi0KBswCBz6lBwcW8AIICOICCQjqAQYGmAEKChYNEpsBDASbAQUcGwcMnAUMDvoCBACBAQICHQ0m4QICCpgCDACXAwkEtAMAHsoECATpAgEO8AIBAlQBAgIGFrUBBwYKBQgCDAQAAwYABgAADQIAAAIACAIABQQAAwYADgAABQgABwYAEBIAAwIACQ4PDghdARCpAgcKUAEirwMGJPkJBQZuAxiLBAAaoAESOOgEBucFjgYBBDQIEA8GBFUPHN8GCAg1BAZuCRCKAQgIjgECHOgBBxRHCgK/AQAISAkKgwEIClUDCpsCBw5bCgiSAgUEDAgeigMHCi8ADHUBHlIKBlcLFqIHCADfAQQA+QELHgUIBLYCAgIoCRDFAQQOsgIGBg0BAgABAnYDBIQBAQ4YEAKHAgcK3AIIDLwBCQgqDAZqBQIzBQIPBQIFAAYADAAGAQoFBwYACBYABBpzBQQYBwxDEBzJBQUENgUGlAEDBFwOFLEGBQhtAAbhAQcI1QEMAuUEAQq/AQMGYQAKUAAMWwAIcggkhAIAFBgLDMoCJOMFmg4RDrsDBAzlAQgAggEHCOcCDArcAg0g4wUICOwBBAQICQ7XAQgUDgcUCgEQEQIEBgQUFQgGAQUOBwEaDgACAAIoBQgaAA8UhgEICuwBAhqKAQICFwICFQ0IKAECMxAALAEGSw0KLAgAXQoAOwMEBQQG1gELCJoCDABMAwimAQUEbQYOgAQHBsgBCAiwAgMEcwUCcQgEKAsEXwgGMQoAAwcgCAIGDAEOuQEHAkAEAl8CAB0GKJMCBQYQAQJZCg6hBwUGbwMEGgMc2wUQQoMJARiYBAUG/gEIEH8HCIEBAwYoIN0F0hMBGCAPApMDCAiEAgIAJAYGrAEJBIECBAQhCQgtCgCUAQIAYgIABQ0eqQYEBBMKCqMBAQilAQEGKwgOBQACAAsEAAoECAEEAAsCBwwACAUIBwoCCAsGBwwECAkOBwAIAAoECA8KBxAACAkEBwAQAAoACAkKBwoCCBEOBwICAAYIAAAYAAQEAAIAAAkYKAQK/gIHJkoGAA8KAIoBDw79AQoYpgUBBsABCAyqAw0GfggCzgIDCgwFAj0GBHoKBLUBDQR9CB6NAgIKZAUMlAIEAHYIAKMCDwrLAgYAmAEIAI8BBRyhBQICDwkElAEGADcIAKUCAwS5AQAGywEBBJ8BBQKIAgYG0wQJGtcDAAyPARIW8wULDHIMGoMCBwr7AQIMUgsM7AIMCPMBAwTOAQMI1AIOKL8FEPsFnBkJDBoKCNcCCxLOAwgI/QIJBvYBAgKVAQQEHQoGEQsIEgAcnwQIEr0DBhA5CQQAAgoIAATMCQQAAAIAUAsEmwoGAgAGAAAABgACBAANBAAOBgADDAADFAAIEAAJCJwKAASbCgcEABIEAAMYAAAMAAcwEggCewIABgUi0gIGFIIDABywBAkCDQgKngMNAsACDATnAQkEugMABlICAEEEBuMCCADfAg0IoAEIGNEBAAyWAQUIhgEIDDYHBD4CABwCFNMFBgBoDQS5AQ4GywQEBtkBAwSpAgUIgwQEHKsJByKOAQYgGgEKIwUO4wIECmIDCnoQIOEDBxR4CusF8BgEBOEBCApgAAqNAQECVggEnQIREtYDAAoHBAzpAQoAXgkarwQBBl0MBD8ACG0EDBkDCAANCAgKAgACAAALBpwKBgAAAAKbCgAEnAoGAAABBJsKBQKcCgQAAAYAAAkCTwYAywkCAgAHBMwJCgAABQbLCQIAAAIAAAIAAAAIAAsKAAAaAAEYnAoEBgACAE8MAAAFBssJCyAHEjSAAgEUYgIUvAEBBqoBAwqMAQcGngEOBjUJAsoCBgB5AQTqAQsCZAYADQUGEhAC9wIPCLoCCgCXAgQChwEAEkwCFKMCCxDeAgECNAEEeAoE1QIGAhwNBMwDCACrAgYCNAcI2AIBAgcFCu0BBgAhAAJFAQbdAgQErQIGHOkOCQjbAggS1wIFBl8MFrwCARQAAgYCEQY6BBAFAgQTARRtChaHAgEMuwIU2wX2GgkmmQMODpcEBQzOAgYEWgICAw0K/gEIBnELBBAGAgMBCssBDgbzAQMMoQENIJ4KAgBPDgAACwbLCQYAAAMKzAkEAMsJBgLMCQ0EywkBAswJAgDLCQICAAoAAAsC+gEOANIHCwLLCQMChAcCAIMHBAYAAgCsCAgCoAEAAgACAssJAALmCgACABECmQESAMsJDQIABggABAoABAAAAwIAAgDMCQMCywkLAswJBgLLCQAEAAUMzAkOAMsJAgDMCQ8CUBACAAkCmwoFBJwKEAgAAAJPAQbLCQIEzAkJAssJCgLMCQ8CywkOAAAHGg0DGicOBm0JDuYDBg4SBBI8CQbCAQgG2AEJBBkGAI4BCQZHBgAUAQILDgAXBQgFBwbGAQgUiQEGDqkBBQYOBwIWCBK7AgEOfAkIhgQCAAACOsUPCgD0AgsCtwMIBKwCAgJjAgiFAwAK6wEACjIHCIEDCAQ0CRR7AQgADgIKDRgJChgKAQYJBwwZCCq9BQrlBfwZBgj5AQIQBAgIxQIPELcBBhaOAQYGeAIoqQINBgMACgAEAAAEDNQJAg7LCQMUAAECzAkOAssJDQLMCQIAywkCBAAHBOYKCgblCgQEAAcC5goBAp8KAACgCgYC5QoAAOYKAQIACgjlCg8IAAoCAAYOAAVONQcQFwYIrgIGEpAEDwbFAgYAlAICAFoCBgAGADoDBCEFAkkGAHwLBn8GAMoBBgBwCwabAQ4AaA0EfwgEGQACGQgCCw8SHwgCLgICAAkIHAoM2QEDIp8DAhIxAAq6AQAQBgEIoQIADLECAC6pBwgAugEEADcHHPcFAhwIAQoABwYADgIABwYAAgQAAQ4JCAAAAAYLDQ7PAQYQuwQY1wW0GQAM8wMAGMoBAAoRAwrVAQMQ7AEKCjUNAn4KCq8DCSoFBgAABQzUCQAQAAYAAAIAUAoWmwoHBAAIAAABBswJDQbLCQgKAAYAzAkPCAAIAAADAssJBgAABgDMCQUIywkGAMwJAgLLCQECzAkAAlADBJsKCQIACAKcCgcCmwoKBAAEApwKAAJPDRYADgAADwLLCQAWBxAMGg0UMggWmgICDPIDBwbIAQEGHQoChgEGAFMLAlwICEsJAg0AGMkBAAgPAAJHAgQlAAjTAQIG5QIACL0CBwSkAQ4CpQICCs8BDwoJAlKmAhACtQMPAo4CEAD1Ag8GwgMACIMBBAyVBgUChgIGEJ8GBA4jCAIAAQoJCQIAAwIADgYAAwYABgAACwYABgAACwQABgIAAgoABwYAEBYlAAQjBQIlAwqxAgAi7QQOgQbGJwYG9wIEBKECBARpCy6NBQACBwIOhwMBIosCBAqrAQUkIgwAAAEKCAMMAAYKzAkHBFACAE8GAAAJBlACCgAAAk8BBgACAAAOAssJDwQAAgLMCQMMywkKAgABBAADCMwJBgDLCQACAAUCzAkBAlACAAABApsKAQScCgYAAAMCmwoGAAAEApwKBQIACACbCgUCAAYCnAoEApsKEQYACgAAAgLMCQkIywkIAAACAAAJCAAEAAAMGAMBDloHCBcBAg0AClYKBIwCDQheDAS+AQMOrAEJBhQSAJYBDQhMBgBvBgAPCwpuCgQTBQwHCggkAAQBDwibAgBOjQsMMKMCBxDrAgMKuQEABGECEHUKCmcFCBsKCAgFBAsGAgoLBAAGAAcDBgEFAgoOBgUHBgMFCAoEFAAECAsHAgAQCD0JEtsCAgj/ARbjBeIrBATXAQIGgwIPCoMHAAI7CA6MAQgS/QIACr8BDRLVBgAELwEC0QEGBEAACjMIEhMLEI0BDg4BBwoIABoAAQzMCQAMAAICywkFBswJBg7LCQkWAAAAnAoKBJsKAQIAAgAACQacCgYGmwoEAAACAgAABgAGAAIPBAEMBAAFBAACAAAAEgUBDjoECpoCCwglCgTcAgYI3AIJBJMCCAiwAgkIDAQMoAEFCEEGADwGAAkJCkkKAloABhsHBBsKCFgHCiYFCrEBDAL0Aw0KlwYKAPwDBAwVAEzjDwkGbwIAKwYABQkIWwgASQUIhQEBFMsBDhC9AQcGmwEFCAgOBgoFAgsBBhEFAgcQAEENBjYOBCUHBjQHBgkIBhgHCiUOADALECcCBAEKDmkPDhUWsQWuHwwAjAQCDIMEDwqjBAQAIAwItAEJFJ0GDAjMAQkIwQMKCLYBDwy5BRAAngIAFL8DCQQxAwIBAQ4BAAIAABoADBoAAygCBRQBCgQGCQYEBAYgBAY8BgAwAQZADQbVAQgGEAgI2gERAsMBEga8Aw0EnQEKBIYDCwZCDgDKAQUIjAEIADYJCAgIAAYHCBQIAA8HCBAIAAsNCAcIAAQIAAQLCAEIAAINBhMMBBQGAAARAg8GAAgMBhQNAgkIBAUFBgEIAgoFBggECCgLBJIBCAqsAQAMWAEM1QEMAhkPCrkBDAJBCQjrAwwCagAi6QQNDM0ECgC6AQka2wUQEP8EBwaSAQUIDA4G1wEFAkIFBqMBBgIWCwIaBgIRAwRqDAJhBQg1CAyjBAMGMwkElAQKCM8CAhQsAQKeAQECCgEEQAICUxS5BaQ8AAzVBwUG6wQACusDAgq3BQQe8wQACGcAEIMDAAztBAAK3QECHsMEABCHAQEUVAYKygMFBJ0DBgaiAQAIJwACPQAGlQEADHoABs0BCwR1DBI8BwpXAAggAAQIBwpBCgTgAQQI0AIJApsDAQJ6BASgAQYEzAEFAi8GAJoBCwafBAwAuAUEBKgBCQLZAwQAngMEBIABBQT1AQYCxgELBMEBCALYAQgCRg0ENQgCNAUGAwwECg0EBQwEBgsEBQoEBgkEAwoGBAcCAwUGABAABAEEAAcCAwYEBAcCCAoGBwcCAwUGAAwAAAUGAQgCAg0EBAgCAwgCAA8EGAgCEwgCAw8EOAgCKQgCCw8EfggCWQQIMAsC5gEKCpMBCAqrAQsCSgoCUQcKjwEGCpUBCwLNAQACIwYCVAgGFAAMzwECAFEBBqkBDw79AwIChQIQDr8DBwSZAwIAJAcG3QEKCJ0CBQYTBASNAQUCTgUCgAIEBPsBCgirAQkCTAEKSwwEzwINEhEOEikEBCwNDkoCFjkDGnsgwQWcPAEQ3QQFCJkGAA6xBAAGKQMI3QEACtUCCgSIAwAQuwQHCIMGARDbAhAQkgcDBBgBAl8BApMBAAIHAAJFAAQxAAICAQJxAQLpAQECzQEBAiMBAjsABt8BEgppAQJnBwhLBQSBAQYC+wEGAG4CALABAiL1BAsGEwoGzgEJBtgBBAqUAgkGsQISAugECwYvCAjaAQcESQUGhwEMAOQBBQYTCAIkBwYRCAIUBQYABwQEEAQCDQIIBgAHBwYDBgAEBgAABgQABQIABwQADgAABQIAAAIABQQACAIABQQACAIABQQABwIADgAABwQABQIADAAAAAIABQIABQIADgAyBQQxBQQADAAyBQIxBQQADAAABQIABQQADAAABQIABwIAAgIADAAABQYABgAADQIAAAQACAAABgAACwIAAQIACAQAAQgACAYACQIDAAgACAAADQgMCAALCAAADwgUCAATCAAABwgKCgIQBQYIAQQCAQIlAQIRBgQqCwJ3BgwdDABoCQzbAgcKyQIKBiwGBqIBCQqLBggAxgIDBK0DBwTtAhACtAEDAusBAwTHAQYEFQsCnwIGAE4JBPcDBgJSCgScAQ8CgQQOBH4HBKUCBQhREgqDAw8G4gEKAM0BAQQGAwZDBQY/DBJkARhECC4AFL0F0EMBEp0EARBXAQjvAgMKvQUACqUDARKbAwwItgQABJEBBQaBBAEEhQIDDrsFDCCQBAkKiwkDBNECAQLxAQECzwIOAqwIDQLpCAQAzAMBAu0BAAzHAgQE9AECAuIBAgCMAQQCOwQYmQkJCFcGAnYFBnYEBDwLBD0ICJACCgTGAgkIUAgAFg0GCgwCDA0GAwgABAgCAg0GAQgABAcIABACBAcEAAkEABIAAAAGAA0IAAYCAAYAAAsEAAYCAAYAAAsEAAgCAAYAAAsEAAUCAA4AAAUEAAUCAAwAAAUEAAUCAAwAAAICrAkHAqsJBwQAEACsCQkCqwkIAqwJAQIABgAADwKzBQQArgIFAsUDBACuAgQAsAIBBJcBBgCGAwsC0wYCALQBAgCyAQIAtAEFAvEGAgAABgAACASsCQ0CqwkGAAAGBAALAgAGAAAFBgAGAgAFBAAGAgAGAAALBAAGAgAGAAALBAAGAgAIAAANBAAGAgAKAAALBgAGAAACBgAJAgAGBgAIAAANBgMIAgAHBhAIAhEACAYHAgIIBhoHAgQEDHwKCuwBBwLZAQkG2QIMDIwCBQiLAgwA8gERBoEFEACoAgUChwEGAnkFAqkBBQKLAgYCGgkC0QIGAiIGAoIBBwK1Aw4A6gIBBMMBAQKtAQcCsQIBCPUCAgjRAwAQ6QQICGQADOMBDQynAgQAKQQADggkvAECFAAREAAGAAADFAAQCDEFCo0CCNcF5EoMBlsBDqUEAwTHAQUGqQEMLqwBADy5DgsM3wYMDvUDCQiBAggG9wMGAMEBDwaoAwQAIQAK5wUEAK8BBQK0AQECZQoWvwgHDEIKBK4CBgj0Ag8ChwIECtICCAAYCQgoCgAGCwgEDAACCQgABgoECAQABwQABQQADAAABQIABQQADAAABQIABQQACgIACwQABgIABgAACwQAAgYACgCsCQQCABEEqwkMAKwJBgAACwYABgAABgAAEQIACAQABgAACwIABgQABgAACwIACAQABgAACwIABgQABgAADQIACAQABgAADQQAEAIABwIABwQAEAAABwQABwQACAIABgAADwSrCRAErAkLAqsJBgQABQIADAAABQQABQQACgIACwQABgAABwYABgAABgAABgAACwYABgAABgAAAAYADQIAAwgDCgIABwgACAABCAACEQgWCAAFCAAJDwh8CAArCAApDwzEAg4E/wEHBlIMBIUCEQTMAgQEDwYAiQIGAv8BCwSCAwYAuwIFBFIKAqkDCwLeAQIGsQIKAI0CCwKWAQYE6wIDAkEBDJ0ECgAtAwqhAwAEqQEABjsHBrkCAAJDCADqAQUC3wEKDCELCu8CAASRARAM/wELCE8MFkoABAoNEAAEHAAGDAABAgAAAhEABB8S3QWoTwgmsQQBBhcDFD0GBF4NBKkEBAbkAgMEvQEQMJ0DAAJTDQ6BCQIErQEMAIwGEQbxChIE3AQJBsMGBwztCQgAxgEGALwCAgr7BgEOvwgJBukBCgACDRSZBQoGngIJBsMBBgbeAwoIvgEJAhIECB8IAAUPBiEIAhwIAAAPBgUIAgQIAAEPBgAIAgAIAAARCgQIAAAIAAALCAAGAAAGAAALBgAGAAAGAAALBgAGAAAGAAACADIFBDECANgCBwLXAgYAAAIAjAQNBIsEEACmBgMCpQYEAtQIDwLTCAYAAAIErAkGAAANAgAKBAAFBAAGAgAGAAALBAAIAgAGAAALBAAGAgAGAMABEQK/AQYCAAUEAA4CqwkFBAAIAgAHBAAGAgAFBAAGAgAABgAJBKwJBgAAAgKrCQEGAAcCrAkGAAAGAAAFBKsJBQSsCQwAAAcCqwkCAKwJCAQADQKrCQIArAkGAAAGBAAPAqsJBgIABgAABAC+Bw8EvQcQAI4FCQKNBQYAAAQA+AMDAvcDAgDYAgEC1wICAKYBCQKlAQYAAAIAAAIAAAIAAAAAMgsGMQYAAAYAAAsGAAYAAAYAAAAGAA0CAAgAAAQGAAcGAwgAAAAGAAkCAQgEBgcEAggCBQAGBwkCLAoEBwAGCgMEcwEKwQEMBhcHAlUFAoUBDgazAREWmwcCGqMHEBzLBQ0GNAoGuQILDFEQABQNAgMIIgYFDgAABAACAgABCgAFBAAGBgAIBgAEJIkBDt8F/EsFBgQDFAgBBh8ADgYAFAIADHUMBEoHDOUCAwbnAgACEQwEnAUJEt0JARz5EQoABggKmQMHDvMHCADKAQUQzQUAAjMCALIBCQLnAwoIigILBIEDDAKmAgQGJRECkwEMAlAGAjkLBCQGAA8FBhUABgsIAgEHBAMMBBULAhIABgMIABEHBgoIAgcHBAQIBAAHAgADBgAGAAAGAAALBgAGAAAGAAANBgACADICADEAADICADECAAACAAAGAAAPAsoBBgAjAgClAQEC2AICANcCBwL4AwYAFAIAiwQGAAAHAr4FAwSAAgYAvQcDBKwJDACrCQ0CrAkGAAAKBAALAgAGAAAEAKsJDwKsCQoEAAIAqwkEAKwJCwIABgSrCQIArAkGAAALAgACBKsJBACsCQYAAA0CpAMCAKMDBAKQBQMCuw4IAKwJAgKYBw8EwxAGAAAMAKwJBQSrCQcCAAgEAAUCAAUCAAwCAAsEAAIAAAICAAIAAAwArAkFBgAGAAARBgAGAAAGAgAGAAARAgAAAgAGAAAGAgAGAAANBAAGAgAIAAANBAAGAgAGAAAJAgACAAAKAKsJDQKsCQAE7QEEAL0HBgAACwb4AwYA9wMGAAANAuACBAStAgYAMQYAAAECAAMEAAYAAAsEAAYCAAYAAAsEAAQEAAIAAAUEAAAGBAYABwgEAA0CDAgACwcGDggCBwcEDA4ELA0CKQYCKAEGBAAGBQYAXA0GpQEOADwCABwBAjcCAOwCAQSRAwQAkgMBAgACADsAADwAAnoDArsFAgDCBAIAABEC9QUOALQBAAIVAQIbCQa9AwoA5AEEBIEBAwTpAQsCywEQAKIBAAJ5AgBmAQLpAQMCfQsCaxACaw0G+wEKAA8EBKsBCwSfAQgAMgkCMw4CPQMExwEJBEMOADMBBvUBCwQCDgC8BQAC/QYFBCcCAPQDAQKlBAYAVwECEAIARQEGOwkCBQMCaQ4CBgkGZwoACgICbwAGKwkCGgEGJQwCJQsCGAwEHwsGEgwAFQAGAAsEDgwEAwsGAAwAAAAGAA8EABACAAAIAAMCAAUCAAMGAAEGAAoAAAUKAAACAAICAAACEQAEHwUERQYGxwEg5wXETQ8MDQgOCgIAAAUGCQMUAAoSCgAEAAkKCwIKAQEECAgKJAkGLBIAKAkOWAAEQQoAcREIoQIIAnkKCNsFAQbVAwUEiQMDBrEDAQa3Aw4C/AEHBL0EAgCmAQQAhAEABO8BBQSzAwAI0wMABOkBBgB/DwSpAgIAFA4AKAEEywEBBNUBBAS1AQUCawcGkQECAG0GACYFAlEEANwDCAzLBQcGJwAKVQUIFAwIBAcCBwoGFwcCBgUGBQwAEAcIDwgAAAEIBAkCABAEAAcCAAUCAAYEAAYAAAsCAAYEAAYAAAsCAAYEAAYAAA0GAAYAAAYAAAsGAAYAAAQAAAIAAAkErAkBBgAGAAADBgAGAAAGAAALBgAGAAAGAAAPBgAGAAAGAAAGAAANBgAGAAAGAAAPApwJCASbCQYAAA0C8goCAPEKBgQABgAACwIAAgYABgAACAAADQgABgAACAAADQgABgAACAAADQYABgIABQQABgKrCQYAAAsGAAYAAAYAAA8GAAYAAAYAAAYAABEGAAYAAAYAAAYAAAAEAA8CAAYAAAYAAAsGAAYAAAYCAAsEAAgEAAcEABACAwsIAAgAAAsOAAYABwYACAIGaAkCCwYIIAAEKgEIZQIAKgkCDAAChgIGBAAGAPMBDQL0ARAE/wMLBDADCiwSAMEHCQbCBwMK0wYDCgAGAtkHABCBBAAU/QQMEuECCwJbCgAICRCBAQAUAQAKCgAKAAAKAAYEAAUGAAwAABEIAAQMAAACAAACEQAEIw4CGwAK6wIU4QWoTg8MDAoEAAUCCgIWAAoAAAsKAAwCAAUGAAECAAgCAA0GCQwAAAAGAAsEAAwCAQAGAAsCAAwECgsGHgwAIwEIEgIAbAAGqwELBMoBDALLAgAGtQELBB4MAqEBDwblARAALgME0QEGAjYHAokCAAj9AgMC4wEBBJMCAwLtAQQohxUCCOcCBQajAgoa5wEABgkIBFoLBMUBDACmAQ0MrQEIACYJCE0IABkIAB4PCCcIAAAIAA4RCA0IAAAIAAACCAAJBAQFBgAABgAABgAGAAAGBAANAgAGAAAGBAAGAAARAgAGAAAGBAAGAAAPAgAKBAAGAAARAgAGAgAGAgAGAAAJBgAGAAAJBKwJAAIACACrCQYAAA8ErAkKAqsJBgAAAwLyBgIAswEBAmgLAoYDBgAABALtAQIClwELAoYDBgAACgKfBQUCiwQGAAANAqwJCASrCQYAAA0CrAkCAqsJBgIABgAACwQADAIACwQABgIABgAACwQABgIABgAABwYABgAADQIADgQACwIABgAABgQACwIABgAACQZGBgBFCAIABwYABQYADAADBQgAAwgACAABBgYcDwIbCAASBghGCwIZAAY+BgBFAAaEAQQEQQYAtQERApYDAgQIAgJlCgCxBAkEugMEBNUDBgTZAwMEqAEABocCCQ6tBBAGxwQNAmIEDDoABFMAIrMGABKlBAECewMCjwEADAAEAAQCAAQABAYAFBAKCAAJFgAFFgAIBAACAgACAhEEBCEM5wWkSwcIHxIOIgUMBAMCCgQIAAUIAAoGAAcEAAcGAAQAAA4AAAkOAAEKCQMGAQQEAAUKAwYAAQAKBAwIOwsCAAAKqQEGBqECAAq9AgUGzQIGEs0IBTSjFgEOiQMDBF8CAEYMALoBBQrFAQYMDQkGzwEMBuABCQaJAgAIYQgAUAkIkQEIABoECh8JAgMGBgAHBgQOAAMRCAQKAAAFBgAIAgAHBAACBgAGAFwGAFsFAgAHBAAIAAAGAAANBgAGAAAGAAALBgAGAAAGAAALBgAGAAAGAAAPBuACBACtAgYAMQYAAA0CygECAMkBAgQABgAABgAADwLKAQIAyQEAADIDAqYCAgCxAQIApQEDAgACAAACAAAGAAAGAAALBgAMAAAFAgAFBAAGAgAFBAAGAgAIAgANAgAGAgAFBAAOAAAFAgAJBAAKAAABCAAIBAMPCAQIAAMIAAARCAAIAAAIAAAPCAAIAAEIABIPCBEIAAAIABQLCAQMBBUJCIwBDASrAREGFQgGiwEIBP8BDQTKAQAE3wEEAuEBBQIdCgDLAQUCFwQE9wEGAG8NBpoBDgCbAwkICwMCaAgAzwIEAl8EBukCAgJXDRhlDhILCwIDCgiBAQMK7wIFEL8EBRIzBgIDABQWBgAJCw4KBgYAAxQAFs0FgEwEAC4KCpsBAAgbAw4KCwYACgAAAgIADQgACgAAAwoABgIAAxgJARYCBQIDAhYbBgCyAQoAqAEFAiEEBFABAmECCr0ECwbvAwgCNwAM1QQAAlcDAj8ECskEB1C/GQwIwQMJBrwBBgb9AgIAYwMEagMCjgIABnkGAtcCAAjKAQUCWgEIBQgCGwQCaQsEjgEIAmsFBmwKAM0CDwbQAgwAJwYA7wEBBLABCQJoBgAJBQYKCAIFAQgEAgALAQIMAgKOAQkGhwEACAAKAIgBBQaHAQIAAAIAiAECAAADAocBAwgABAAAAAIAAgCIAQIAcQICIQICHQ0CKgwCEw8GFAACABAAGwcIGAgAEwcIEggAJwcIKggAEwAIMgkCHQAIBAgAIAkIGwgAHAcIHw4EMAkIIwAMUwgK2wEFAjIHEo8EAAaZAwYGiQMGBHUCAiENAhQABnMGAFQKAKUCCQg/BAajAQYCWg8C5wEMAtoCCQihAggIiAEECM8BCQqbAQYUvQEFUtcGChpbDNkFvE0EJMUBAgAAAwIAAxYADA4ACQoJBRIBBAQIBhjUAQcKVQwK9QIJBpUDBgbzAgEO6QUJBqcDAA6ZBQB2xRsADJsBBASnAwMC7AIEAIMDAAbyAQEMqgMBCHoECNACBgAACAAAAQIAAgAAAAIAEQIABgAADAQAEQIAEgAAAAIACQIABwYAEAAABwIAAggABwKZAwAEKggC8AIFAqkEAAQPAgDPAQACIwQArgYHArMDAgDPAQQC+wIBArwBBADNAgMCoAMBAowCBAShAgIEYQcCvgMGAuECCAKLAgACEgIAQw0C9gYMAMcFAgAUDwjmBgACDgwA0wEHCugBBAAUCAJhBwoOCQqjAQwI4QELBHoGBG8FAiwQAssCAgAxAAI3DwLSAQYG1wECCs0CBxi/CAICBQICDAACMAgGPQAI8gINAuMBAgK0AQIAEAICYgQCggIJBOsCDADkBAsC8wQOANoEBABvBwa/AgcC2wMBBu8BEADQBQkC/QMKCOoCCQSNAwAEKwAWZAUIrwMIAvwBBQyJBgwC9AQLBvMFDBSUAgAQCAIIYQAKLwIGQQLFBbxHEAwEAhQABwYKAwoABAoAAAYAAQQJAQIAAQYBAiiAAgAW7wUI1AHtJw0CAAYAAAUKAAQAAAoAAAsigwIMAAANHNcIAAKeAgIAVQACzAECAq4BAArgAwQAXQoIOgcEmQEJCJcBAiDFBAoQgwMHAlADDvcDACLsBAoARwgEpQMPBLYBAAa7AQoAnAEEAI8BBwQWCgJ3DQiLAQoCRwUMHQcGVg4AGgUEDwYGBg0EygECBhUIBuUBABB9ABKmAgYEugEAFl0NEPUKChCdBQYAeAy/BbJKCBCeAQcMhwEAHCEGIrcDDwT8AwYCzwIBBK8BCgC1BAAG3QIEAN0BAAJrBw4VBgb/AQAEBgAQDQmsAfcZCgAACQIABgD6AQIAdQIAdQMC7AECAHUCAHUHAg0GAAACAAANAgAEZOsHBAAyAgJuCwrBARIAgQIRQosHDg49AQIAAQwfAAIEAQYSCgIfDQgbBgQWBgAACwIBDAQKCwZBDAQ+AwIEBAIJAgYHBQYfCwSTAQ4GlgELDlEKIoABABqWAQAGXQsGhwQEGskNGtsF9E0FBjgOBl4FBvIBAwpfBghgByLRBAgWswkFBvYCBAbPBAUEqgQBAogBAgCzAQAUlwkGBJMBBggNBcIBgRUFAgAMBgAPbIkLCgC2AgIOjwQNOp0HBBRHCAYFAAQABRISBQYRAgQADgIMDQQJBgABCgQMCwIJBgABBggMCQILBRQFARQJAgIEAggGABoIDgoGBSDPCAsa9wki6QXaSAcs0wMAAmcAAncAAnUABqsCAQhNCAjJAwkE4AMKBP8DBAAnDwSwBQYIuwQMAIMBEQKgAwYikwMFDqIBCAQ7CAZjAwIuCwwEDpgBqxICBgAFAgAJBJcCEASYAgV0lwwHDpkEAUDJBQIIVw4EBAsUFwQAAAEUCgoAAAsKAgYAAQgCAAkIFggGFQ8KCQoECgcCCQEUAAoICgEUCQQgkAEBBCMADq8FHOMFuDsRBhAEABwDDu8CCgCbAwQyrwgCFAkHAgcGLAgBCgYACg8FDBEMBgkFBloLAgYMBKQBCQSAAQoCUAAGgAELAqMBDATiAQQCxgIDBHMJAqUCCgDwAgQAvgIDBP0CBADoAQACBwsEyQQIALwCBADuAQACSAME0QIEAvgCCwSLBwgA4AIEALwCAwa3BAYAwAIRYv8WDgIABwIAAAoAAHbxEAUO+QEQAP0DB2ACARYKCgAACwoABgAABgAACQoAAQYABgoACQ4ACgoABgIAAAgADRQJDgAAARgSCSj9ChrzBeBABxShCBAk6QQDDi0FEhYKAgoNFgAKAAALDAAOBgAABgAJBgQGAAAHCAsGAAwBBhEABi4FBj8GAG4IAAMCAj8NBBoKBNQBDQKJAQoIjAQHBkoGApYDBgAVAgC5BAcIkgkCAnYCAhYCAPcBAgJBBwSAAgQAIAIAvQENDpECAAIjAgIkCAAsAgLXAgEKuQIHXrEVBgAABgAADYQByxQCDs8EBAJfDACFAQsGnwEACs8BDAhwCwigAQAKbAAQ0AEABEYABgYCFCUBHAoKAAANCgAIAAAGAAACBgAPBAAIBgAIBgANCAAIAgAEFAANCAAEBAAKAAAJBgkCJCsKCjALCF8EBiMCDL0EBhC/BgzvBaI4BwKIAQQiowUDDEQMCAIFFAwCBAAHCAAIBgAGAAAFAgABCAAFAgAABgAEAgAMAAALDgkDCgsMGkQLDuoDDgCrAg8S6goMBMcCAgIRDRQGBgCBAQQCPwBU7RUACgAGAAALAqsCAYQBsRgKADkCGuUDDSbyARAK7AELAjwOAjELBkgFBjESABkJDhEBIAoIBgAEAAANBAAABgAGAAABBgAGAgAEBgANBgAIBgAGCAABFAAJBgkFCAACDAEMKpEBBAzbBAbpBb4xDAATDwQ0BiyzBAgUjgENGBIKBgAACgAJBAAADgAKFgkHINIBBggCBAJ1BxSACAQAkQECAhsCArEBAgJJAgIfDxC6AgQCHQNQ0xQOCNsBCQLcAQoI2wELfpkZBgIMBRinBAgEIwQEwgEEDtADCyyJAQQAAwcGCBACAQ0QAAEgCggGAAQKAAkCAAEGAAYAAAYEAAUCAAYEAAcKAAgGAAEIAAIAAAQAAA8SCQEIAgYMQAoMpAEPGNEFBg7RBAoMkwMIhQbaNgI8rwMCGngCAgAHDgoMBgkDBgAHCgoMCgkBLGELHAESEhARApwFBAShAgYOnwEIVuUOEQKfAQoAAAUKAAB81xgABJQBDAL1AQ8UNQ4CEQUGIQcSiAIICNIDAgIiARD3AwQEBgkYtQEODgALBgoBLgAGCAAGBAACAgAPAgAKAgAFCAAOCgAPDAkEFCYGAAIJGHgIAFUDBKMBCgJuAQbLAQIAJwEQ6QUM1wW2MgAUZwAQrQIDBiwIFBsHBl4MDh8DBhQADgQEBgINDBIKCC4GBioJBBsEEK0BBAZTBQSRAQYEbgke9gEEBCMEBtMBBwZbBgIOCAJeDVKDDAoAAAOIAaUaAQhBBxocBgIoCACPAQQEPwMQugECBAINFiEMBAEABBMCEAALFgoBAgAKCgkJAgoABgAOCAkLDAoGFAkJFgoEFAkOGuQBCw79AgICPQQEHAYAfw0a5wQGBmwYzwWuLQAINgAWhgMAFD8AClgCBg8AFugCD0j3BgoOSwAKVAEQXQgIhwICGuMMAxqCAgIApgEBAs8BAgCuAQIApAEPBIoBDgAADwoACgAABgAADQoADAAAAQTdAwQE0AEAWscaAwoEBQYCBQbIAQ4O3wIJIuwBDgCeAgMi+wMLRsABAhQCDAQ+AAwJDxg3BBQIBiQdBRLnAggCbQYGIgTdBa4vBA5RAArNAQAQHQYUpgUACBwACnEADLwCAAYAAAr6AgYSiQERCO8EEADKAgcMrQEKAEYDDr0DC1DNBgIM/QQOBBMREIsIBgToAgIAXAIENgkSJAYEFAoACw0KDAYAAAgACwIAAAsKDAoACwAIMQEIkwIFBr8DAgqTCgkQwQMGAEUFBjIQAt0DCQqVAQUKyQEAMKEBEAymAQcIjwEAGIACBxIvDgagAQkUywIGBAsIBEQREqUBAhQvCAjyAQgEDQACGgUIFwIYbgAOdw0maRIKrwMPFmgIAk8ICFgJEL8CAwZYGM0F9CoAEKIFAAraAQEMVwxAmgEACDQAEJwBDwLHARAGShEM0wMEBmIDCKkBEgR2EQZDEgZhEQYCBAAuCAj3AgIQ/wEACn0ADPEEBwyPBAICOwYAoAEDBoUBAAoyAw4bCAIEBAAUAwIRBQwAAggAAQIABAAAAgQjAAa1AQUI/QMGDq8IDRDpBxImHwUGpQMLDKEBBgqMAwUGqwIGEgIFHpYCDACGAgEm1QEDFucBCAhcBCSwAQ8SUAoKwAILCpMEDAyTAgUIlQEIRAwJIL8ECgpVDvsFvDIBFKcBAAi0AQAMsAIEBH4AEv4BAgQHAAzrAgACCAAIWgAIzAEACkEFCH0AAiUEJNkCCQycAQwYYAAUzQYFCoECARCJAwASnQIADskDAgTKAQMEAgYQVgMElwMBFNsBCADwAQcU1QQKAF0DEJkFBTiLDAI49wEIAJgCC2jlAQQeiAIIAKYFBUDpCgQG3gECCGYABEABoQEBBwG9AQHMAQHZAQEIAe4BAfwBAa0CBAcHpgIOAgcHAgetAgIHpgIBBwABwgIB0AIB0AICB9cCAAHzAgEHAewCAgfzAgEHAYEDAQcB+gIB+gIBBwEHAvMCFQEHAQcCiAMHAZ0DAwePAwcAAQcBpAMBBwEHAg6IAwEHAQcBlgMCB50DAQcAAwcOjwMBBwIHlgMClgMHAZ0DBA6kAw4HARUCpAMVArIDBwEOAwerA/gDAQcBqwMCBwcCpAMOAAGyAwIHwAMBBwHAAwQHB8cDxwMDBwcHAg7HAwAAAQcBBwLVAw4BBwHjAwMH1QMHAdwDAeMDAQcC1QMVAQcBBwIHBwIHBwEOAQcCDrkDAQcBBwG5AwIHuQMBuQMBCAHAAwHHAwHHAwEHAQcBzgMBBwIHwAMCB8cDAAHHAwIHuQMCDgcBBwIHuQMDuQMHFQUHxwMODg4ABQ7AAxUOBwMHBwcEBwfVAwcEBwfOAxwCB8ADAeoDAwfqAwcCB/EDAQcDBwfqAwEHAQcBFQIH3AMBBwEHAdwDAgfOAwIHxwMCB8cDAgfAAwACB7kDAQcBBwEHAAEHAQcBnQMBBwGdAwGkAwEHAasDAQcCB5YDAQ4BBwOWAwcHAcADAwcHsgMBxwMBBwEHArIDBwEHAasDAgerAwABBwEHAaUDAQcBBwO5A84DBwKyAwcBsgMCxwMHAwcHuQMBBwADBw65AwUHBwfOAwcFDgcHwAMHBA4VsgMHBwcHDgerAwcVBCqkAwcOAgedAwIOBwMHDrIDAgcHAQ4CB7IDAAAEB6QDDuoDAwcHnQMBqwMDB50DBwEHAAGyAwMHwAMVAdUDAgfVAwAB6wMCB+oDAeoDAQcB4wMBBwEHAeoDAQcB8QMBDgIHBwMH3AMHAw7VAwcDB9wDBwQH1QMHBwMHBwcBDgUHzgMHBwcC4wMHAQcBBwHcAwEHAs4DBwEIAQgBxwMBBwEHAcADAdUDAQcCB9UDAQcBBwIHBwADB84DBwIOBwQOBwfVAwMHDgcDB/EDDgIH+AMBBwEHARUCB+MDAgfVAwACDtwDAwfxAwcBBwHqAwIH+AMBBwEHAAIH8QMCB/EDAwcI4wMAAgfcAwEHAQcBBwEHAAMHuQMOAwfAAwcAAdUDAQ4CBwcBzgMCB84DAtwDDgEHAQcB8QMD+AMHBwQH8QMHDgQH8QMqHAIHlAQFBweGBBwOBAcHmwQjBQebBA4HDgUHogQHDhUFB7AEDgccBMUEDg4HBgfTBAcHBwcE4QQHBw4B9gQB9gQCBw4BBwHoBAEHAAIHzAQEDgcHxQQBBwQHBw63BAMHCb4EAg4OAQ4AAgfFBAIHBwIOsAQDDrcEBwHFBAMHsAQHAgcHAQcDDgepBAEHAQcBqQQDB6IEBwMVjQQOBAcHB6kEAgcHAQcAAge+BAEHAAMH0wQHAgfaBAAAAe8EAgfvBAACB/YEAQcAAf0EAYQFAQcBBwEHAfYEAgcHAwcHDgEHAQcBBwHoBAEHAgcHAwfTBAcDB9MEBwQHDr4EBwIH0wQCxQQOAhUOBAfhBAcHAQ4CDg4BDgIODgHaBAIOBwIVxQQCBxwCDg4BDgIOBwHMBAIHDgEOAg6wBAMOBwcBxQQCBwcBBwEHAwcHBwIHBwH8CAEHAqkEBwEHAQcBqQQBBwIHBwEVAbAEAQ4AAgcHAQcBDgMHogQOAAQHqQQHBwIVlAQBBwEHAaIEAQcBBwGbBAMHBwcDDgeUBAABDwEHAgcOAQcCBwcBCAEHAQcAAgf/AwAEB/gDB5kFAYYEAgf4AwIHBwIH+AMBBwAB+AMB+AMBBwGGBAEHAYYEAQcCBw4BBwLqAwcB8QMCB/gDBgcH6gMJBwcEB/gDBwcBhgQBhgQBBwEHAYYEAQ4BBwPcAw4VAQcBDgAAAge3BAABzAQCzAQHAgcHAAACB8UEAdUKAgcHAQcB1QoBvgQBvgQFBwe+BA4VAegEAw7TBA4BDgHhBAEOAQcBBwABzAQAAwfaBA4CB9MEAtoEBwIO4QQBBwACBwcB9gQAAgfvBAEHAQcAAfYEAf0EAweLBQcDB4QFBwEHAwf9BA4AAosFBwGLBQEHAQcBFQIHBwEHAe8EAAIHBwGLBQH2BAMHB+8EAwcH9gQEB/YEBwcEB/0E0QUHBQf2BNEFBwcBzgoBOAMHFRUAAwcOFQMOB8UEAhUqBQcOBwepBAQOBwepBAEjARUAAqkEIwEVAQcBzAQBBwHFBAIHDgIHFQEHAgfhBAHhBAEHAAEHAQcBBwHmBQABlwYClwYOAp4GBwGsBgQHngYODgUHB5AGDg4FBwcHDpAGBA6sBgcHAwcHDgEHAQ4CBwcBBwEOBAcHB4kGAQcBBwEHAAGXBgIHDgIHBwEVAgcVAw4H9AUBBwEHAgftBQEHAQ4DBwcHAgcHAQcBBwACB9EFAAIH7QUB7QUGB98FDgcH/wMFBwcO0QUHBQcHCdgFDgMH2AUVAgfmBQIH3wUC7QUHAwfmBakEAe0FAe0FAQcB+wUBBwEHAuYFBwMHBwcCDtEFAQcCB9EFAQcCB8oFA8oFB7AEAQcCB9EFAiOuBQEHAQ4AASoBMQEOAAIHEwIHFQEVARoAAg4HARoBBwABEwIH7wQBEwIc2gQBBwHvBAE/AtMEKgIHMQEOAwcH2gQD0wQOKgEOATECDr4EARUBBwIOHAEVATgBDgIVBwMOBxUBKgEHAQcBDgEjAQ4BDgH1CAAB9QgCDvgDAQcB/wMBBwGGBAYc4wMHIw4HAwcHBwQOmwQVDgQHBwcHBgcHDgeNBA4CBwcEBwcHmwQCDgcFB5sEBwcOAakEAAKpBBUDBw6pBAMHB6IEAgeiBAIHqQQBDgEHAAIHBwIOogQAAgebBAEHAQcCB40EAgcHAgcHAf8DAY0EAQ4D/wMH7wQAAZsEAweUBAcClAQVAakEAQcBBwEHAqkEBwKpBAcBBwGwBAUHDqIEB4QFAwcHogQCB6kEAaIEAakEAgccAhwHAQ4CKv8DAAEHAAEaAhUOARwBDgEOARUAAgeLBAABjQQBBwEHAcUEA+8EBwcBBwH2BAMV2gQOAQcCBxwCHMwEAwcHBwMH0wQHAgcHBAcHBwcCDgcCBw4CBwcBDgIOBwMHBw4DBwcOAQcCDgcBtwQCB6kEAgcHAgcHAgewBAWpBAcHBwcBBwEHAQcBBwEHAAEHAQcB0wQE0wQHFQcEBw7oBBwEBwcH/QQCBwcHBwfvBAcOB4sFAweEBQcBiwUCBwcFB/0EBwegBQQH9gQOoAUChAUHAf0EAgeZBQEHAQcCB5kFAg6LBQIHBwIOhAUBBwKEBQcBBwKEBQcBBwEHAQcDiwUVBwEOAwcOBwAEFSPhBAcAASMBIwEHASgBBwEOAQ4CIwcBDgLvBD8BBwUVFf0EBzEBHAEOBBXoBBUjAAAEB/YEBxwBDgEHAALRBQcDBwffBQUHygUHBwcCB+0FAe0FBAcVB9gFBAcHDtgFAgcOAwcH2AUC3wUOAAIH7QUAAQcBBwEHAQcCBw4CBwcCBwcBFQEHAAHKBQIHBwMOtQXaBAEOAbwFAQcAAwmgBQcAAiOEBQQHBweSBQIOkgUEBw6uBRUDBwcHAgcHAwcHtQUEBwcHtQUCtQUVAwcHBwIOmQUCBw4BBwEHAAUHB5kFBwcCBwcCB6cFAqcFBwGnBQEHAQcBBwKbBQ4BBwEHAcMFAQcB0QUCB8MFA8MFB+gEAgfDBQABFQIHDgEHAAEHAQcBDgIHmQUBmQUCB5IFAQ4CHPYEAAIHhAUBDgEVAQcBOAEOAhUHAw4H0wQBFQMHHBUDFQe3BAI4FQIVBwUHFRyGBBwAAgcOARwBDAK+BA4BFQEVAAEVAQcBtwQCB7cEArcEBwQHtwQHsAQFBxWbBAcOAwcOqQQCBwcFBwcHogQHAcUEAQcBvgQGBwcHBwebBAIHBwUVmwQHBwcCBw4DBwcHBAcHmwQVAAO5BAcHA7cEBwcEB7cEBxwDB7cEBwG+BAADB+gEDgMH6AQHAgfoBAAB6AQGBwcH4QQOHAQHBwf2BAYHBw7oBA4OAwcHBwUVDuEEDgcDBwcHBAcO7wQHBAcHB+8EAwcHxQQFB+8EBwcHAgf2BAIH7wQFB+gEDgcHAg7vBAEHA+8EBwcCB+8EAAEIAQgB4QQBBwEHAeEEBAe+BBUHA9oEBwcBBwIIBwEOAQcCB9oEBNoEDgcHAwfoBAcE4QQHBwcBBwEVAQcAAAABFQEVAAEOAQcAAAEHAQcDBwepBAMHDg4BogQAAgcHAQcABAebBAcOBAcHogQOBQcHmwQODgIHtwQBBwQHB7AEDgEHAgfhBAEHCAcHB8UEFQcHFQMHDgcEBwcHtwQFBwe3BCMcAgcOA/YEDg4IBwcH0wQVBwcOAgcHBwcO2gQODgcHAgcHAgcHBAcH9gQHAgcHAQcAAw4HmQUCBxUDBw4HAwcHkgUCBwcBBwABiwUEB5IFDgcEBweZBQ4EDgcHkgUEBwcOmQUEBweSBR0DBw4HAg4HBQ4HhAUOFQMHBwcDBw6LBQMHB5kFAgcHAwcHBwEHAgeEBQEHAQcDB5IFBwABHAEHBA4HkgUHAQcBBwGZBQEOAwcHkgUCBw4CDosFAg4HAwf9BAcDBw72BAEHAQcBBwEHAQcBrgUDB64FBwIHBwYHBweSBQcOAgeuBQQHB6AFHAEHAbwFArUFFQIHDgIHBwEOAQ4CBwcCBwcFBwcHygUVAgcHBA7DBQcOAwcHBwcHB7UFFQcHDgMHBwcFBwfKBQ4OAwcHBwUHB8oFDg4EBwcHBwcHBwe1BQ4ODgUHDgcHHAQHBwfYBQUHB8MFDgcEBwcHIwIOygUCFQcDBw4HBRUHvAUODgMHBwcDDgfYBQYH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kQIOFeUCBwcOgwIVBw4HBQcHB60C0AIBBwUHtALJAg4HAa0CBAetAgcHAge0AgIHuwIAAbsCAQcAAgemAgEHAAAB3wICB9ACBAgID8oCBAkJB8kCAgcHAQgAAQcDB7sCDgK7AgcDBwflAgIH5QIB5QIBBwMH3gIHAeUCAAQHB9ACBwIH1wIC5QIHBAcHBw4CB94CAwcHBwQOBw7QAgMHDgcDBwcHBQ4HB7QCFQMHBwcDBwfJAgO7AgcOAgfQAgQOwgIOBwQHB7sCDgQHyQIHDgQHyQIHBwIH0AIE0AIHB7IDAAAB7AIBCAEIAQgBCAEIAQ4EDgccmAICFQcEBw4HpgIDDgetAgACBwcDrQIHsgMABA6YAgcHAgcOAweYAg8EB58CDgcBBwGtAgMHB84DBQcOwAMOBwMMzgMOAAAB1QMCzgMHAgcHAQcDzgP/AwcCB8ADAg6yAwMHDgcDBwcHAgcOAwcHBwUHB6QDFQcCB7kDA6QDFQcCDrkDBwcHB50DBwcOAwcHqwMDBwekAwQHpAMcBwLAAw4CB8ADAQcBwAMCDrIDAgcHAAEHAasDBAcHpAMHBAekAwcHAaQDAwfOAw4CzgMOBgcHxwMOBwcDBw7VAwUHB9UDHA4CDvgDAQ4BDgMHBwcBBwIO4wMBMQEOAQcCDgkDFRUHAwkHBwEOBQcHBwcHAgcjAg4HAwcVFQQHCQcJAQcCB9wDAwkHBwMVwAMHARUDCQcHAQ4BBwADBwcHAgfNAwEHAAHOAwEHAccDAoYEBwIHBwQV8QMOBwMHDv8DAwcHlAQEB+oDDhwBBwIHmwQFBwcHhgQOAgeNBAQHB/8DBwOGBAcHAZQEBAcHhgQVBQeUBAeyAwcCqQSrAwAAAbcEAwewBAcEBwepBAcCB7AEA6kEBwcDBwe3BAO3BAccAg7MBAMHxQQHAwcH2gQCBw4DBwfFBAMHBw4DB74ECAQHFQ6UBAQHBwepBAIcDgEHAgcOAqIEBwEOAQ4AAQ4AAwcQCQEKAh7cAwEHAQcCCg4BBwHjAwIHHAEKAc4DAQcBBwEHAQoBwAMBuQMCB9UDAQcBzgMBzgMBBwEOAxWkAw4BBwIHBwG5AwEHAQcDBweWAwUHB50DDgcEB50DDgcCsgMOBAcHBwcEDgekAxUDBxUHBAcHnQMxBAcOlgMOBgcHB4gDFQcBBwMHpAMOAqQDDgIHBwMHsgMOAAIHDgQHB7IDBwUHqwMHB4EDA7IDBwcEBw6dAwcDsgMHgQMBBwEHAQcBpAMCB6sDAAIHBwIHnQMDB5YDBwEHAAIHFQMHB4EDBwcH+gIHBwePAwGWAwIHiAMCBw4BBwMH+gIHAgfzAgMH7AIHAQcDDt4CBwEHAewCAQgBBwHlAgEHAQcB+gIEBwfzAg4EBwzsAg4C8wIOAAEHAfoCAYEDAQ4EBwcH+gIEBwcHBwUHDuwCB4EDAwcHBwIHBwQH5QIODgLzAg4DDgcOBAcHBwcB8wICBwcCBwcCBwcBBwMH3gKBAwPeAgcHAgfXAgMH0AIVBdACBw4HBwYHDuUCBw7QAgMHgQMHBAf6AgcHA/oCBwcBjwMCiAMHAgcHAY8DAAIHgQMEgQMHDt4CAAQHB/oCFQKBAxUAAQcDiAMH7AICBwcBBwGBAwEHAQcBCAEIAQcB5QIBBwHlAgEOBQwH1wIHBwAD1wIHBwIH3gIB5QIBBwIH3gIBBwHsAgMHBwcEBwcH8wIDBwf6AgMH7AKdAwPsAgcHAQcCBw4EBwcO0AICBwcEBwcHDgIOBwQHB8kCFQMHBwcDBwfQAgMH0AIOAtACDgMHDskCAwfXAogDBAfJAgePAwMHyQIHAwfCAgcDB7sCBwHQAgABBwAABAfeAgcHAgflAgUHBwfQAg4DBwfeAgUHDtACDgcEBwfeAgcEB94CBw4E3gIHBwcCgQMVAQcCDogDAQcAAZYDAxOWAwcCBwcBBwACB48DAQcBjwMCBwcCB4EDAZ0DAQcBBwEHAQcBiAMCBwcFB4gDBwflAgGPAwEHBAcOBwcEBwcH7QUCDpYDAgcHAQcAAweIA9cCBAcH+gIHAgf6AgP6AgcHAgcHAwcHBwEOAwcH5QICBwcBBwH6AgEHAQcDBwflAgEOAwcHBwEOAgcOAQcDBwcHAwcHBwIHDgIHBwEHAQcCBwcCBwcBBwG7AgIHrQIBBwUHBweYAgcBBwEHAaYCAQcB5AICB5YDAZ0DAQcBBwEHAYgDAgeXBgGIAwMHBwcBBwIHngYDB5cGBwIHBwMHBwcGBwcHB8ICBwMHBwcDBwfCAgUHB7sCBw4CB8ICBQe7AgcHBwMHyQIHAskCBwHQAgEHAQcBBwO0AgfAAwEHAAEHAgfCAgEHAgfXAgEHAQcC3gIHAQcBBwHsAgEHAt4CBwHsAgQJBwcJAwgHBwIJCQEJAeUCAxUHBwQOB9cCBwEHBAcHB9cCBQcHuwIOHAACyQIHAQcB5QICB5YDAgfrBgEHAQcDiAMHBwEHAY8DAZ0DAAIHBwMHuQMOAge5AwEHAcADArkDDgEHAQcCsgMcAQcBCAEHAAIHwAMCB7kDAQcBBwEHAQcBDgIOBwEOAQ4ClgMHApYDDgIHBwEHAeMDAQcBBwEHAfEDAeMDAQ4DFQfVAwMHFQcDBw4HAwcHBwQOwAMHBwABxwMC3AMHAgfOAwABDgEOAQcCDgcCB8ADAQcAAgfOAwMHxwMHAAHOAwEHAgfHAwEHAQcBwAMBBwEHAwcHBwEHAgekAwGrAwMHnQMOAqsDDgEHAAEHAQcBnQMCB5YDAAEHAQcBBwACB9UDAQcCDscDAg4HAc4DAgcHAwcHsgMBDgMOpAMHAQ4BFQEHAQcDB5YDBwEHAQcCFYgDAwcHiAMDBweBAwOPAwcHAwcHiAMDDgcHAQcCBwcFBxzlAgcHAgeBAwIH+gIEBwcH5QIBBwMH5QIVAwfeAg4CB+UCAAHsAgACB94CAQcCBwcBBwAByQIBBwAAAQcBtAIBtgIBBwABBwIHnwIAAAEHAAEIAQcBBwEHAQcBBwEHAQcBBwEHAQcBBwEHAAEHAAEHAQcAAQcBBwIHBwEHAAEIAQcBBwACBwcAAAABBwAAAQkAAQcBCQEHANYLBw4GBw4Cnw+RAQcOAQcOAv8PAv8PAf8PAf8PAf8PAf8PAv8PAv8PrAH+Bwb/D78BDw/bAf8PA/8PAf8PAgcOAf8PAgcOAf8PAgcOmwH4AQb/DwL/DwP/Dw==";
  }
});

// src/nav/donnees/averse.js
var averse_exports = {};
__export(averse_exports, {
  default: () => averse_default
});
var averse_default;
var init_averse = __esm({
  "src/nav/donnees/averse.js"() {
    averse_default = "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mAICpgIHAaYCBgeYAgfZAQ4HAwcHkQIBBwMHkQIHAweRAgcCmAIHBJgCB4MCBwGYAgGYAgMHigIHAweKAgcDB4oCBwMHigIHAweDAgcDB4MCBwMHgwIHAweDAgcDB4MCBwIHgwICB/wBBAeiBAcHAfwBAwf1AQcFB/UB1wIHBwL1AQcHB+4BBwfQAgcHAwfnAQ4FB+cBBwcHAwfnAQ4HB+cBBwflAgcHAu4BBwMH5wHzAgHnAQHuAQMHB+ABAQcBzAQDBwfMBAMH0gH6AgHSAQLSAQcC0gEOBAfgAQ4HAwf1AQcDB/UBBwIH9QED/AEHBwODAgcHAweKAgcDB4oCBwQHigIHBwQHigIHBwQHigIHBwQHigIHBwMHkQIHBAeRAgcHA5gCBwcDuwIHBwYHtAIHBw4HAtcCBwQH1wIHBwQH1wIHBwMH3gIHBAfXAgcHA+UCBwcC5QIOAgf/AwAAAfoCAwedAwcBBwMHB5YDAQcCBw4BBwIHBwIHBwIHBwEHAQcBBwEHAgcHAQcBBwABBwEHAQcBBwEHAQcBBwEHAQcBBwEHAQcBBwIHBwEHAQcCBwcBBwIHDgIHBwHEAQAEBwe2AQcBBwIHtgEBBwEHAQcCBwcBBwEHAAMHB4wBAQcBuwIGBwcHDnAHAQcEBwcHcAMHdwcBBwIHBwMHBwcCBwcEBwdbrwECB1sBWwOfAgcOAXACBwcDB5MBBwIHkwECkwEHAgeoAQACB6gBAqgB1wICB6gBAa8BAq8BBwEHAQcDqAEHBwLSAZ8CAQcB0gECB5ECAweRAgcHB4oCFQcHBw4DB6YCFQQHtAIHBwIHtAICB7QCArsCBwQHtAIHBwMHtAIHAAMH0AIHAdcCAdcCAgfeAgLXAgcAAAMHyQIHAckCAQcCBwcBBwEHAQcBBwEHAp8CBwEHAgcHAgcHAQcBBwEHAQcBBwEHAQcCB+ABAgfgAQAFBwcHBwcDBwcHBAfgAQcHAwfZAQcCBwcBBwEOAtIBBwACB9IBAAMHywEHBAfEAQcHAgfEAQEHAQcBBwEHAQcBBwACqAEHAAQHoQEH2QEBoQECB6EBAaEBAgcHAQcBlgMCB6QDAasDA5oBDgcBkwEEB8sBBw4FBwe9ARUHAwfSAQcABAfZAecBDgLZAfUBAdkBBAfSAQcOAwfLARUB4AEDB+cB5wEB5wEB4AECB+ABAuAB5wEB5wEB9QEBkQICigK0AgK3BA4CBw4DBwfMBAODAtACBwIHIwEHAQcCBwcCB+ABAuAB3gIFBwcOtgEOAwcHBwQHBwcHBQ4HvQEOFQIHBwEHA8sBBw4C5wEHAcwEAwcO2QECDtkBAecBAdkBAecBAecBBOcBB4EDBwHuAQLnAQcB/AEB/AEBgwIC/AGIAwIH9QEB9QEBgwICB/wBBPwBDge5AwOYAgcHAdACAdACBNACBweIAwLeAo8DAgfJAgQOBwfCAgYOB7sCBwcHAgcOAwcHBwMHB7QCAwcHrQIFtAIHBw4HAtACDgPJAg4HAskCBwL6AogDAoEDBwGIAwGIAwGIAwGIAwGQBgMHB/oCAgeBAwKBA4gDAYEDAvoCBwEHAvoCnQMDgQMHlgMCB4EDAoEDBwOIAwcHAZYDAgfHAwQHsgMVgQMEBweyAwcEB7kDB4EDAge5AwUHqwMHB4EDBwcHpAMHBwfzAgMHB7IDBgcHBwedA/oCBAcHB6QDBQedAw7zAgcBqwMCB50DAgedAwEHAaQDAgcHAQcBjwMBjwMGBwcHB/MCDgIHFQIHDgQHB+wCIwQH7AIOFQQH8wIVDgMHgQMOAweIAw4DB4EDFQOIAwcHAQcCB4kGAQcCBw4CBwcCB4EDAfQFAvMCDgMH5QIOAALzAgcB8wICB/MCA/MCBw4BjwMCiAMHBAePAwcHAZYDAQcBBwGWAwGWAwIHBwEHAAIH+gIDB/MCBwL6AgcDDg7sAgEOAw6BAwcBDgGPAwEOAogDDgEHAQcEB/MCBwcEB/MCBwcEBwfsAgcFB/MCB6QDBwLzAgcC8wIHAgfzAgIH8wIAAAQHBwcHBQcHB+wCBwMHDgcDBwcHBQcH1wIHFQIHBwQH1wIHDgMHBwcEB+wCBwcCB+UCAvoCBwEHAYgDAg6BAwOBAw4HAoEDqwMDB5YDBwSPAwcHDgOyAwcHAwcHBwIHBwQHpAMHqwMBqwMB1gYDBweWAwIHnQMCnQOyAwGdAwMHjwMHAZYDAZYDBgePAwcHB6sDAaQDAbkDAgcHAQcBqwMBBwEHAw6PAwcDBweIAwSPAwcOBwADBweWAwMHlgMOBAedAwcHBAedAwcHA6QDBwcDB6QDBwGrAwEHAaQDAgelBgQHlgMO+gIClgMHBAcHB5YDAgcOAwcHBwQHB4EDBwIHiAMFiAMHBw4HAwcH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BwfQCQ4HDgcGB+UJDgcOBwcHB+wJDgcOBwYHgQoOBw4HBwcHiAoOBw4HBgedCg4HDgcHBw6rCgcOBwcFB8cKBwcVAwcHBwgHBwe5Cg4HDg4CBw4GB84KDg4OBwgHBwfVCg4HBwcDBw7jCgYH6goHBwcHAwfxCgcBBwMHB/gKAwcHmwsEB/EKDgcDB/gKBwQH8QoHBwQO6goHDgEHAv8KBwPqCg4HBAf4CgcOAYYLAgeGCwMHB/gKAwcH8QoC+AqSBQEHAwcH4woCB+MKAQcBBwEHAQcBBwEHAQcBBwMHB6QKAgekCgABBwEHAQcDBwcHAwcHBwIHBwIHBwMHBwcDBwccAwcOBwUHBwcHFQUOBw67CQ4DBw4HBQcHBwcHBg4HB60JDhUEBxUHBwMHDgcFBwcHB5gJBw4HpgkOBxUHAwcOBwUHBwcHBwUOB6YJFRwDBw4HBQ4HBwetCQYHBweRCSMVAwcOBwQHBwcOBhUOB/wIDhUDBw4HBgcHBwf8CA4EDpEJFRUEBw4HFQQOBwcHAhWtCQMHDgcFBwcHBwcFDgeKCQ4VAwcOBwQHBwcHBQ4HgwkVIwIHDgMHBwcFBweKCSMcAgcHBAemCRwOBw4HkQkcBwcVAQ4FBwemCQ4VBAcHB7sJBg4HDpEJFRwDBw4HBAcHBwcGDgcVigkHFQMHFQcEBw4HBwMVFRUBBwMHDgcDBwcHAw4VpgkDBwcHBAcHBxUDBw4HBQcHBweRCQQOB7QJBwMHDgcDDgcHBg4HgwkOByMEBxUHHAUHBwcHFQMHtAkVBQ4OBwefCQMHBwcEBwcHkQkDBxUHBAcOBwcFBw4HB4MJBxUHgwkHFQ4OAwcVBwUHDgcHDgQHDgcHBRUHgwkODgMHFRUDBw4HAwcOnwkFgwkODg4HAQcBBwEHAQcBBwIHBwEHAQcBBwIHBwEHAQcBBwIHBwIH4AgBBwEHAQcBBwEHAQcBBwEHAQcBBwEHBQcHBwcOAwcH2AwCHIUIBQcOB/4HBwMHBxUDBwcOBAcHB/AHAwcH8AcDBwcOBAcHB9sHAgcHAwcHDgQHBwfGBwIHBwMHBw4DBwcHAgcHAwcHDgMHBwcCBwcDBwcOAwcHBwIHBwMHBw4CBw4BBwEOAhUHAgcHAwcHDgMHBwcCBwcDBwcOAwcHBwIHBwIHBwIHDgEHAQ4CFQcCBwcCBwcBBwEHAQcCBwcCBw4CBwcFBwcH2AUHBQcH2AUOxQQDBwcHBAcH0QUHAgcHBAfDBQ4OAgfYBQQHwwUODgMHygUOBAfDBQ4OBAfKBQ4HAgfYBQQHB8MFBwIHBwMHvAUHAQcCBw4CBwcAAQcAAaAFBQcHiwWpBAcBBwG0CQKLBQcBkgUABg4OB/YEBwcDBwcHBAcHB4QFAwcOFQQHBwfoBAYHBxXTBA4HBQcHBwcOBgcOFcwEBw4GDg4OzAQOHAIHBwQHDg4OBAcHBw4GBw7aBBUODgUHBwcHxQQCDgcEB+gEBwcFBwcHBwcDBwcHBw4HDtMEBw4HAwcOBwMHBwcHDgcOxQQHByoDBw4OAgcHAwcVBwMHDg4GDgcHtwQHDgMHFQcGBw4HBwcHBQcODgepBAYcB5sEIxUVAgcHBgcHDgcHvgQDBw4HBAcOBwcFFQe3BBUVAwcVBwMHDgcFBwcHB9oEBBW3BBUOAwcOBwMHBwcCDswEAwcOBwQOBwcOBgcHB7AEFRUDBxUqBAccqQQ4Bw4HDqIEBw4OBAcOB6IEBQcHBwcVBg4HogQODhUEBw4HBwMHBxwGDgccjQQVFQIVBwQHDg4cBgcOFZQEFRUDBxUOAwcO4QQEBwcHDgYHBweiBBUVAwcHBwYHB7AEFQcHAwcHBwUHB7cEBxUDBwcHBQcHsAQHDgEHAsUEBwMHxQQHBQe+BAcHBwQHB74EBwEHAwcHtwQEB7AEBwcCtwQHAge+BAO3BAfOAwMHB7cEAwcHqQQEBwcHmwQJBwcOjQQHBwfVAwcDBwcHBAcHogQHAgcHBQebBAfVAwcBBwAEmwQHBw4BtwQCsAQHAAH3BwGpBAQHB5sEBwcHBwcV/wMODgMHB7AEAwcHBwUHBwebBA4DBxUHBAcHFf8DBgcHB4YEDhUIBwcO4wMjBwcOBAcHBwcDDpQEDgUHBwcVqQQGFQf4Aw4VBwIHqQQFBwcHHOMDBQ4H+AMVFQIHDgIHBwQV+AMVFQMHDgcFBwcO+AMxBg4H+AMHDhwDBw4HBQcHBweGBAcOBw7qAwcVFQMHDgcEBwcHBwYOBw7xAxUVAwcOBwMHBwcGDhXxAxUOBwMHBwcEBwcHjQQDBw4HBAcHBwcHDgcO4wMOFQcFBw4HBw4CBwcEDvEDFRUEDgf4AyoHBwcH8QMVFQcDBw4HBgcHBwcHFQgOBwcH4wMHDg4DBw4HBgcHDgcjxwMFDgfxAw4HAg4HBQcHBwcHBQ4H6gMHBwIHDgUHBw4H4wMGFQfVAwcHBwMHBw4CBw4GBwcHzgMHFQcHB9UDBw4HBwEHAfgDAQcBBwEHAAAAAAIH4wMCBwcDB9UDpAMDB84DBwLVAwcB3AMFDgfAA6QDBwEHAQcB5AYDB7kDBwHAAwLOA/EDBAcHBwcDBwcOBAcH6gMHAwcHBwIODgMHBwcCBwcDBwcHAwcHDgMHBwcCDgcDBw4HBAcHBwcDDgcOAwcOBwQHBwcHAg4HAwcOBwMHBwcDBwcOAwcHDgMHBwcFBwcHBwcDDgfzAgMHDgcFBwcHBwcEDgfeAhwDBw4HBQcHB9ACFQUOFbsCBw4DBwcHAwcH1wIEBwcHBwQHBwfCAgIOFQMHDgcEBwcHBwMOBw4DBw4HAwcHBwEOAgcHAgcHAgcHAgcOAgcHAwcODgMHBwcDBwcHAgcHAwfnARwAAuwCDgIHlgMDB48DFQMHnQMHAaQDAqQDBwIHnQMAA6QDDp8CAbIDAqsDBwLOAw4CB+MDA+MDDgcEBwf4AwcCB/gDAQcBBwEHAQcBBwEHAwcHBwIHzgMBBwEHAcADAwcOBwMHBwcFBweyAw4cAgfcAwPAAwcVAgcVAgcOAgcHAc4DAQcBBwEHAwcHBwIHDgMHBwcCBw4CBw4DBwcHAgcOAgcOAwcHBwIHFQIHHAUHBwcHBwMHB+wCAgcHAgfeAgMHB9cCAwcH0AIDBwfJAgIHBwIHFQMODrQCAwcHBwMHB60CBAcHpgIHAgetAgGtAgIHpgIBrQIBrQIBBwIHnwICnwK2AQMHmAIHAZ8CAwcHkQICB5ECAQcBBwIHxwMDBwcHAgcHAgeyAwEHAwcH2QECDgcBBwEHAgfEAQEHAwe9AQcCvQEHAgfLAQEHAb0BAgcHAhyoAQIHFQMHDgcDBwcHBAcHmgEVAgevAQOaAQcOAQcBBwGhAQIHrwEDrwEHjwMDB68BlgMBtgEBtgEBtgEEB68BB5YDArYBBwABtgECvQEHAdIBAgfLAQHaBAPgAQcOAQcCB5ECAYMCAgcOAwcHkQIDB/wBFQT8AQcOBwEHAQcBigIDwgIVBwIH+gID+gIO9QECjwMHAZYDAgePAwGWAwGWAwEHA4gDBwcCB48DA48DB8sBAgePAwGPAwEHAogDywEBgQMDgQMOBwYHDgf6Age9AQUHB4EDB70BAgcOAwcH+gIFBxXlAge2AQQHBwflAgEHAgcOAewCAgcOAw4H0AIBBwEHAtACtgEDBw4HAwcHBwQHB8ICHAIHwgIFwgIHBw6vAQIHFQIHDgQHBwcHAgfCAgMHDgcDBxyYAgEHAwcVrQIEBwcHDgMHDgcDBwemAgMHnwIHBQcHB4oCBwMHB5ECAwcHigICBwcCBwcBBwEHAQcC9QEHBQfnAQcHqAEAAwcHjwMBBwHnAQAABA7SAagBBwEHAdIBAwfLAa8BAssBrwEBywEB0gEBBwUHB70BB/UBAQcBvQEBxAEBvQEAAQcBBwGoAQIHFQIHDgMHB68BAweaARUCmgEVAQcBBwGoAQEHAAIOmgECB5oBA5oBBwcAAagBAqgBBwKvAQcAAAHgAQIH9QEC9QEOAAIHgQMBBwGBAwMHDgcDBwcHBAcHlgMVAgerAwOWAwcOAQcBBwGrAwMHB9wDAwfcA8ADAAAEB5QEB6QDAgeUBAGUBAIHjQQCB40EAo0EnQMDDv8DBwMHB/8DAgeGBAIHhgQCB/8DAgf4AwEHAAQHB+MDBwQH4wMHBwMHDtwDAw7VAxUBDgQH1QMOBwLVAxUHBwfVAw4HDg4EB/gDDgcDB/8DBwQH/wMHBwMH/wMHBAf4AwcHAwf4AwcEB/EDBwcDB/EDBwQH6gMHBwMH6gMHBAfjAwcHAwfjAwcBBwMH3AMHAwfVAwcDB9UDBwIH1QMEB84DB9cCBQcVqwMHBwQHBwe5AwEHAQcEB6sDB9cCAgerAwMHsgPXAgIOpAMDBxWWAwcHBwePAwcOBwIHDgMHB7kDBAePAw4cBJ0DBxUOAwfAAxwEFasDFRUBBwIHBwQHB7IDFQUHFZ0DBw4EBwe5Aw4EB7kDDvMCBAfAAw7lAgPAAw7lAgIHwAMAAsEGDgMHsgMHAwcHqwMDBwekAwIHBwIHpAMCB50DAQcDB48DBwQHjwMHBwGdAwGdAwKdAwcAAp0DBwMHnQOPAwABBwABBwEHAAUHDvMCBwcFBwcH+gIOBQcHBw76AgQH+gIOBwMHB/oCBgcHBwfsAg4DDvMCDgIHBwMHDuwCAwcH7AIDBwflAgMH5QIHAgflAgIH3gICB9cCAQcDB9cCBwMH0AIHAgcHAgfQAgPQAgcHAeUCBQcHBwcHBg4HB8ICBwcDBxUHAwcOBwQHBwfQAgUHB7QCBxUCBwcEuwIHDg4D5QIOBwUOB8kCDg4EBxXJAg4EFQ67Ag4CBw4DBwcHAgcHAgcHAQcBBwEHAAAAAQcCBwcDB4EDpAMCgQMHBAeBAwedAwIHgQMBgQMDB/oCBwKBAwcBiAMEjwMHBw4CxwMOAwfcAw4GBwcHxwMHBwIHBwQHDrkDDgIHBwIHBwLHAwcAAw7HAwcFBwfHAwfJAgIHzgMDB8ADBwMHwAMHAwcHuQMCB7kDAbkDArkDBwUHBwe5AwcDBw4HAwcHBwMHB7IDAgeyAwSyAwcHBwEHAscDBwEHAsADDgIHBwK5Aw4BBwIHpAMCpAMOAcADAg7WBgPOA5YDKgIOuQMBDgO5AwcHAQcBBwEHAwcHDgIHqwMDBweWAwMHnQPjAwKdA+MDAZ0DAZ0DAZwHApYDBwGdAwIHjwMDjwMHBwIHlgMBnQMCB50DBgcHlgMH/wMcAwcViAMCB5YDBAcHiAMHBAcHBwcFBwcH+gIVBgcH8wIHDgcFBwcHHOUCAgcHBQcH5QIVqQQCBxUCDgcCBwcCBwcDBwcOAgcHAgfeAgEHAQcB1wIDB8kCBwIHyQIAAgfXAgEHArsCFQYHDge7AgcOBAcHB8ICAQcDBw7XAgUOrQIVBw4DB8kCDgUOtAIVDr4EAwfXAiMC1wIjBAcHBwcHDgflAgcVB/8DAQcBBwLlAhwCB6QDBQeBAwcVBwMHlgMHBJ0DIwcHAgcHBAeyAxUHAdUDAgfVAwPVAw4HAwfqAwcC8QMHAwf4AwcAAwcH8QMCB/gDAvgDBwIHnAcAAgf1AwAFB/8DHA4HBAcHB6kEAwcHBwIHqQQEBweUBBUBBwKiBOUCArAE1wICB7cEAb4EBgcHB7AEBwcEBwepBA4FB7cEB7sCBwIOsAQEBwcHsAQDBw6bBAQHFZsEIwYVDo0EBwcVAhUHBAcHBwcEBwcHqQQCBwcCmwQVBAcHBwcEBxWUBAcDBw7IBgQHB5sEtAICogS7AgQHB40EwgIFBweGBMICBwMHFQcDBxUHAQcAAQcBBwQH4wMHBwYHBw7HAwcHAwcHFQUcB7IDBwcBIwEHAAUHDgerAw4GDgcHsgMHBwACBxUGBwcHpAMOBwIHBwYHB6QDBwcOAgfAAwEOAgcHBAfOAwcHAs4DDgIHBwABzgMCB8ADAAIHwAMCuQMHAAIH0QUCB6sDAqsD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rwECB68BAAMHB6gBAagBAQcAAAAAAAEHAAEHAAAAAlsOAwdb/AEAAwcHTQIHTQJNBwIHTQQHBz+RAgEHAdACAAIHMQMxB4oCAwcH7gECB+cBAu4BBwGRAgACigIHAQcCB4MCAgf8AQEHAQcBBwEHAQcBBwEHAQcAAQcBBwEHAQcBBwEHAQcBBwEHAQcBBwIHBwIHBwEHAQcBBwIHBwEHAAEHAQcBBwEHAAAAAADrCeEAwP///z/n//8E/x+Y//////z//wL/AQDk//+P////Av8fAPyH//D///8C4T8A+P////8P/wT/PwAA////f/7/Av8fAAD4//+f/f86HwD/z/9+4PM//wW/B///////////AfyD//////////8C/wf+////f/8B/gH/B/7///9/////Af8/8Pn//0/+//8C///wP/j/5////wT//8P/////////Af//w/////////8DH/wP///////n/wL/nx/w////P/P/Av9/Hvz///9/+v8B//9/4P/////+/wH//z/4w///5///Af//f+D/f4D//v8C////4Pz//////wH////BP///////QgDA////R/z///8CH/if///5H+f/8QEP/PP///v/////AQf5//////////8CPvD/////j///Awb/gf//////+//8Hf///4H/H//f//8J///PP/j/////nwL///9z8P/////vAeH/wf/g//////8D////AwD4////PzDw//////8EjvA/AQD4////Ef7//2MB4P////8f//9/4AKAB////5z///8/AgD/////A////3kl////f+D//////wT/////gJ////+MAf////8P/v/zg/8C/////4Pn////zQH/////D/4//D//Af///w8AwP///+dOAP////D///8HAAL8H/8///////8PAvn////P/////4EB/P///////+P/PwH/D/4///////8PAvz//////////z8Cn////8z/////gC3//R///+D/////Aif////5wP////8B/////z/8/////wP//D/8f/D/////AvPx/4+fgf////8B//HP/wPA/+Gf/wIf//9/AgD4////b8D///+b////AQAD//////fh/8Ef4AI//n/+3///nw/4Av//////////Z/AB//////////+f4AHw/+PxP/+f/w/8Af////+//x//H/gm//D///9/4P///wL+/////x/4//H/Ao//////AP//D/8B8/////8PPv///wUff/5//B/w+f//ASf+//9/APiD/8ct//+//+f/x/8BPwKP/9///////4H/Af//////////4P4C/////////3+Q/wT//z/7////HvD/Av///+P/P/AP/v8E/////////8P//wX/x/////9/8A/4A//f/P///w94//8C////////Cf7//wL///3///yD////Af//////Pwf///8D4//9///9gP/j/wH/+f///3/g////Af/88//8DwD8//8z///n/////2f4wwP//3/+//9/A/z/Av////P//wMAAP8C////z//D/wf//wb/8///////4P+HAf/P/////wAAwP8B/3/+////P8D+/wP//+f//8Mf5v//";
  }
});

// src/nav/donnees/soir.js
var soir_exports = {};
__export(soir_exports, {
  default: () => soir_default
});
var soir_default;
var init_soir = __esm({
  "src/nav/donnees/soir.js"() {
    soir_default = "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tQMGAAAFRIEGABihAgACFwxGywYJDqkBARifAgYmpQMJhgHLBxICAAkGAAgGAA8CGwoEAAYAAA8CAAoEAAYAAA8CAAAGAAYAAAgAHA0GGwYAAAgAHAQGAAsCGwYAHAUGGwYAHAYAAAUGAAYAAAsCGwwEHAsEGwYAHAYCABEGGwYAAAYAHAYAAAAGABEEGwYAAAYAHAUGGwYAHAYAAAkIAAgAAA8CGwgEHAYAAA0CGwgEHAYAAA0CGwQIAAYAHAYAAAsIGwYAHAYAAAsGGwYAAAYAAAEGAAcGHAUIAAwAAAQgAAcMAAQONwAOPwUkpQEEUK0CBFqbAwAYawAgWwAYGwMQHAQIABThB94tAQhXAzr3BAIEKwAKbQYAAAEkowMNUrkHABaHAgAELwAWiQIABC8AFPEBAAIXABihAgACFwICEwgIbwcKSQQAAAKGAeEHCgQACwYABgAACQgbCgAACQYABgAABgAACwYcBgAABgAADQYABgAACAAADQYABgAABgAABwYABgAABgAAAAYACwIABgAABgQACwYABgAABgAACwgABgAACAQADQIABgAABgQABQIABQQADAAACwYABgAABgAABQYABgAADQIACgQABgAAEQIABgIABgIABgAAEQIADAQABgAADwYACgAABgAADwgACgAABQgbBgAACwgcBgAABgAAAAYACQQABCQAABpJAAgjAgIJAQYbAAQRAA4/AzDbAQ4SYQ0GABCkAYsFEQwbEAAAAgwAABgcAAwABpsI6jEOOOMEDUiRBgICFQAamwICGqUCBAhhABC/AQAauQIDiAHDDAIEJwAajQICGosCABqNAgEIUQIQKQAKAAYKGwcGHAQGAAcCAAgEAA0CAAgEGwcCAA4CAAUCAAUCAAwCAAUCHAcCAA4CAAcCAAUCAAACABAAAAUCAAcCAAYIAAYAAAsCAAYEAAYAAAsCAAYEAAYAAAsCAAoEAAsCAAYAAAgAHAICmAELBLMBBgAcBwYbBgAABQYABgAABgIcCwQbBgAACgQADwIABgQACgAADQYACAAABgAACwYABgAABgAADQYACAAABgAADQYABgAACAAADwYbCAAACAAADwgACAAABgAABQYcBgAADQIABgQABQIADgAAAAYAAAYAAAYAAAgAAAYAAAYAAQoAAgYbAAYbAggjBQYbBgAAAAYbAAYZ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AlsHAlsHAVsB3gIBVAFUAwdGBwJGBwQHRgcHAk0HAVQCB+cBA+cBBwcE5wEHBwcE7gEHBwcD9QEHBwGYAgMHkQIHAZgCAZgCAQcCigIHAZECAgeKAgIHBwIHBwIH/AEDB/wBBwKDAgcCgwIHAYMCAQcBBwEHAgfuAQIH7gEBBwEHAQcBBwEHAQcBBwUHuQMHBwcBvQEEB68BBwcFB7YBtAIHBwK2AQcHB68BB7QCBwcHAweoAQcFB6gBB8ICDgKoAQcCB6EBAQcEB/gDBwcEB5MB5QIHAZMBAAKMAQcDB4wB7AICjAHsAgMHhQEHBIUBBwcHAgeaAQMHmgEHBAeTAQcHBZoBBwcHBwOoAQcHBAe2AQcHBAe2AQcHBL0BBwcHBgeRAgcHBxUFB5ECBxUHArQCBwS7AgcHBwPJAgcHA9ACBwcB7AIDB+UCBwHsAgLsAg4EBwfzAgcCB/oCAQcBBwEHAAIHBwIHBwIHDgEHAQcBBwABBwEHAQcCBwcCBwcCBwcCBwcBBwEHAQcBBwEHAQcBBwEHAgcHAQcBBwEHAwcHDgIHDgEHAa8BAAQHB6EBBwEHAgehAQIHBwEHAQcBBwEHAQcCB3cDB34HAn4HAYwBAoUBBwEHAwd+jAEBBwEHAwdwmgEBcAKtAhUB8wIBhQECBwcDB3cHAgd3AncHAwcHBwMHjAEHAgeMAQKFAQcBhQEDB34HAoUBBwKMAQcFkwEHBw4HAucBtAIC7gEHApgCBwKtAgcDuwIHDgLQAgcC3gIHA+wCBwcD8wIHBwL6AgcCB4gDAQcBBwAB+gIBiAMCB/oCA/oCBwcBBwGBAwQHBwfsAgMHBwcCB+wCAgfsAgEHAAEHAQcBBwEHAQcBBwEHArQCBwEHAAEHAQ4CBwcBBwEHAQcBBwMH/AEOAwf8AQcCBw4BDgEHAAQHBwcHAgcHAwfnAQcDBwfgAQEHAAPgAQeDAgMH4AEHAgfZAQEHAAMH0gEHBAfLAQcHAgfLAQEHAQcBBwEHAAK2AQ4CB7YBAAUHB68BB+4BAge2AQKvAQcAAbYBAa8BAge2AQG2AQHAAwMHtgEHBAevAQeDAgG2AQG2AQIH2QEDB+ABDgPgAQ4OA/wBBwcD9QEHBwIH/AEC/AGfAgQH9QEHDgMH7gEVAYMCAQcBqQQBBwGiBAMH9QEHAfUBAZsEAfwBApsEBwH8AQH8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B48KAgeICgIHgQoCBxUBBwEHAQcCByMBBwEHARUDBwcHAwcHBwcHBwcckQkHBwMHBwcEBwemCQ4EBwcHBwUHB5gJDgcIBwcOigkHBweXBgQHBwcHBgcHHPUIBwcFBwcOgwkHBAcHBwcFBweDCQcHBQcHgwkHBwMHDgcFBwcc4AgHBgcHDucIBwcDBwcHBAcH7ggHBAcH5wgHAQ4CDhwEBwcHBwMHB9kIAwcH0ggBFQIHywgEBwccrwgDBwcOAgfECAIHvQgDDq8IDgIHBwQHHJoIBwMHrwgHAweoCAcEBweaCAcCBwcGBwcc9wcHBwIHmggDB5MIBwQHjAgHDgQHBwf+BwIHBwYHDiPNBw4OBAcHB/cHAgcHBAcH8AcOBAcHBw4EBw7bBw4EBwcH4gcFBwcHDtQHBA4juAcHBAcHBwcEBwfUBwcEBwfNBwcDBwcOAwcHxgcEBwe4Bw4DB78HBwEHAwcHBwMHB7gHAwcHvwcCB7EHAweqBwcDB6MHBwUOlQcHBwcBBwGjBwKcBxUBBwKqBwcBBwQHBwcHAgejBwIHlQcCBwcCBwcEBwcHgAcEBwcH+QYCBwcDBwfyBgEHAQcBBwEHAQcBBwEHAQcDBwcHAgfBBgEHAQcCBwcCBwcBBwEHAgcOAgcHAgcHAQcBBwQHBwcHBw4HDtEFBw4VAwcOBwQHBwcHBA4H0QUOBAcOBwcEBwcHBwYOB7wFDgcOBQcOBxUHBQcHBwcHBg4HtQUVFRUEBw4HFQQHBwfmBQYOB7UFBw4cAwcOBwQHBwcHBg4HFaAFFRwFBwcHBwcEDgcHtQUFFbUFBxUVAwcOBwQHBwcHAw4HBwMHFQcFBw4HBxUEBw4H2AUEFbUFFQ4DBw4HBAcHBwcFDgcOtQUVAwcOBwQHBwcHBg4HDqAFFRwCBw4DBwcHBQcHDqcFHAUHBzGZBSMHBweuBRUHBxUHBw4HDq4FFRUDDhUHAQ8HBw4HB7UFFRUDBwcHAgcVAgcOBAcHB7wFBwcHB7UFBw4VAwcHBwQHBwf7BQMHBwcDBwf0BQMHBwcEBwfmBRwBDgQHBwftBQMHBwcEBw4OpQYDDgeQBgYHDvQFDgccBAcHB4IGAgcHCAcHB9EFDhUODgMHBwcGBwcH5gUcDgIHBwMHggYOAAEHAAEHAAGQBgQHB5cGFQIHpQYCB54GAgeXBgIHkAYBBwEHAAEHAQcBBwABBwEHAQcCBwcEBwcHygUCBwcEBxWnBQcDBw6uBQIHBwIHBwOuBQcOAAEHAgcHAgcOAQcAAAEHAZIFAweLBQcCiwUHAQcBtAkABQcHB+gEDgMHBwcGBwcHB9MEDgMHDgcFBwcHB9MEBg4H0wQHDg4FBw4HDgcHBwcHBwcOvgQHDgcOxQQODhUCBxwCB4QFAwfaBCoDBxUHBQcHBwcqCgcHByr/Aw4ODgcOBQ4VsAQVDgMHDgcEDgcHBwUOBw6+BA4EBw4HBwMHFRUFDhWpBA4jBQcHBw4HBA4HB5QEAgcOAxUHFQYcDo0EHAcVARwHBwcVDpsEIwcCFQ4FDhWbBBUOAwcHBwQHBwe+BAMHDgcEBwcHBwQOB6kEFQMHDgcEBwcHBwYOBw6GBBUVAwcOBwQHBwcHBgcOB40EFRUDBw4HAwcHBwUOB5QEFRUEBw4HDgMOBwcGDgcOhgQVBwMHDgcGBxUHB4YEIwcVB4YEBwccBwEVBQcOBwcOBQcOB/8DKgYV/wMHFQ4HAQcCBwcFDgeGBA4VAQ4EDo0EFRUEBwcHBwUHBweiBBUHDgcH/wMVFQ4DBwcOBAcHBw4FBwcHB7AEBA6bBA4OAwcHBwMHB6kEAQcDmwQOBwMHqQQHBQeiBAcHBwQHB6IEBwEHAwcHmwQEB5QEBwcCmwQHAwcHBwIHlAQCB5QEAo0EBwMHqQQHAweiBA4CB5sEAweiBAcCogQHAakEAqIEBwIHogQBqQQEBwcHBwQOB6kEHAIHDgQHBwcHBgcHB5QEHBUCBwcHBwcHogQHDg4DBwcHBA6wBA4OAhUVBQcHmwQVDgUHBw6pBA4DBwcVBwcHBwcHlAQHAw4OBwcHBweUBAcHBwIcBwQHBwcHBwcHjQQHBw4HAwcVogQGDgf/AwcODgIVBwUHBw4HmwQGDhXxAw4VBwMHBwcFBwcH/wMVAwcOBwUHBwcH/wMGDgcO8QMcFQMHDgcEBwcHBwUOB/EDFRUCBxwEBwcHBwYHBwfxAxUVAgcOBQcHBwccBBzqAxUcAQcDBxUHBQcHBxXcAwgHDuoDBw4HDgcJDg4H8QMHBwcHBwMHBwcEBweNBAcDBw4HBAcHBwcFDgfqAw4OAgcVAwcHDgQOB+MDDgMHDgcDBwcHBQ4O1QMHBwMHBwcDBwfjAwMHBwcFBwfVAwcHAQcB4wMBBwEHAQcAAAIHswYAAgfPBgQHqwOdAxUDB6QDsgMBpAMCB50DAp0DBwAAAwedAwcCnQMHAAGdAwABnQMClgMHApYDBwMHFQcEBw4HBwUHDgcOwAMEFbkDFQcDBw4HAwcHBwQHsgMVDgMHBwcCBwcDBwcHAgcHAgcHAQcCBwcDBwcHAgcHAwcHBwMHByMEBw4HBwQHBwcHBBUH5QIOBAcVBwcFBw4HB+UCBAcHBwcGDgfQAg4HBwQHDgcHBQcHBwfeAgYHBwfQAg4HBQcOBwfJAgUHBwcHuwIFBwcHuwIOAwcOBwMHDrsCAAACBwcAAgcHAwcHBwMHBwcDBwcHAgcHAgcVAwcHBwIHBwEHAooCDgSrAweRAgcDBwekAwIHpAMCpAMHAasDAwedAwcCnQMHAgedAwKdAwcFxwMHBwfnAQUHzgMHB+ABAtUDBwQHB9UDBwIH1QMBBwEHAgcHAgcHAQcBBwEHAgcHBAcOBwcEBwcHBwQOB4gDFQEHAQcDiAMV4AEFBwcHB50DAwedAw4HBwcVB/MCDg4CBwcDBw6IAwIHnQMBBwIHgQMDgQMHBwIHBwIHjwMBBwEHAQcCBwcCBwcCBwcCBwcCBwcCBwcCBwcDBwcOBAcHBwcDBwe7AgIOrQIDBwemAgQHB58CBwMHB58CAgcHAgcVAg4OAwcHBwMHB4MCBAeDAgcHAZECAYYEAZgCBAeRAgcHApgCBwIHmAICmAL1AQMHB4oCAgeKAgEHAQcCB/wBAgf1AQMHB+cBAwfnAQcCB+cBBAcH2QEHAwfZAQcBBwIH2QEC2QGKAgMHDgcEBwcHBwQOB8QBDgEHAQcB0gEBBwHgAQQHBwcHBQcHB70BDgIH2QECB70BAr0BDgHZAQIH9QEC9QHQAgMH7gHXAgIH7gEBBwIH4AEAAe4BAe4BAwfgAQcC4AEHAucBDgH1AQL8AQcCB/UBAYMCAoMCBwSRAgcOBwORAg4OBAcHBwcEDgcHuwICB8kCAQcCB6YCAqYCFQQHBwcHBQcHtAIHBwEHAwetAhUBtAIBBwMHB4YEAgeNBAOtAtkBDgMHrQIHAbsCAcICAtACBwHXAgMH0AK9AQAABAfCAgfEAQHJAgADB7sC0gEAAQcBlAQAAQcCB/8DAAMH/wMHAYoCBQcHgwIHgwIEB4MCB4MCAwcH/AEFBxXnAQf8AQMHDhUEBwcH4AEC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7AIHqwMCB+UCAvMCuQMCBw4EFdcCBwcCBw4CBwcCB9cCAgfQAgMHDtcCBAcO1wLAAwMHB54GBAfXAsADDgGXBgIHpQYC1wLOAwQHBwfQAgUHB9ACBwcBBwQHBwfCAgYHBw60Ag4HAgcHBAcHB8ICAgcHBAcHuwIcAgfeAgLXAgcAAweBA5YDAwf6AqsDAAH6AgEHAvMCpAMCB5AGAALlAgcAAgfcAwEOAgcHAAEHAQcBBwEHAQcAAbIDAge5AwG5AwADB6sD1wIDBweyAwMHpAMOAAG5AwEHAQcBBwGrAwUOqwMHBw4BBwKyAw4CzgMHAQcAAw65A8ICAg7AAwQHsgMOtAIDHKQDuwICBxUBBwEHAqQDBwIHDgMHlgMHBAcHDvoCAgcOAweBAwcDiAMOBwABBwAClgMOAQcCpAORAgABtQUCB8ADAQcBBwEHAQcBBwEHAQcBDgEcAQcBBwEOAAEHAQcBBwEHAAIHyQIB0AIEDge0AhUCCQcB0AIAAtACBwMHDo0EBA7CAg69AQIHwgIB0AIEBwcHBwLCAgcBBwIH1wIDtAIOFQUH1wIOtgEHAxXCAssBAgfJAgIHyQICwgIOAwcHmwQBBwIHBwMHB60CA7QCB+ABBAetAgcHArQCBwIHrQIDrQIH0gECBwcBBwIH/wMCnwLgAQIHBwIH/wMDB/gDBwABkQIAAQcBBwEHAQcBBwEHAAMHB+ABAQcBCwEHAdkBAAMHywGKAgABywEEBwe9AQcHBw6vAQcHB4MCAwcHtgEFBwcHB70BBw4HqAEOBwcHAgcOAgcHAge2AQEHAAIHywECB8sBA70BBw4B+AMB4AEBBwHZAQLSAQcC5wGRAgH8AQMH7gEHAAGwBAABBwAAA4oCBwcBmAICB5ECBQcHgwIOBwUHBwcH/AEGBxUH5wEOBwYHBwcH/AEVAQcBBwIH/AED/AEVFQUHBw6RAgcCB6YCAgemAgIH2gQEmAIHwgIHAwcH2gQBBwGRAgKRAgcAAQcAAgeRAgGYAgIHkgUAAAMHtALXAgK0AtcCAZkFAwe0AhUCB9ACAgfQAgEHAgfQAgEHAwfJAgcDyQIHDgQHwgIHBwLQAgcB1wICBwcCDsICAgfCAgMHB9oEBAcHBwcDBwcHBQ4HnwIOBwIHDgIOBwQHB5ECDgEHAbQCBgcHnwIOBw4CB7QCArsCkQIC3gIHAAIHBwIHBwIHxQQCyQL8AQHXAgIHyQICB9ACAgfJAgIHyQICB8ICAwe7AgcCB7sCAckCAdcCA9ACBwcEB9cCBwcB3gICBw4DB94CBwIH3gIBBwEHAwcHmwQCBwcCB5QEAAYHB60CBwfSAQQHBwemAgUHB58CBwcCB60CAa0CAAAFBwcHB5ECBg4HigIHBwcBBwMHBwcDBweDAgMHB/wBBIoCBw7uAQUHkQIH5wEHAw6KAu4BAwcHigIDB4MCDgEOAgcHAgeDAgEHAQcB/AEBBwEHAeMDAQcC5wH1AQHnAQPgAQcHAwfgAQ4DB+4BBwMH5wEHAwfnAecBAAUHB9kBBwcBBwHgAQUHBwfgAdIBAgcHAwcHBwMHB6QDAQcABAfZAQcHAwfZAQcB4AEABgcHBwe9ARUCBxUCBw4EBwe2ASoEB7YBFRUDywEVDgIH7gEDB+ABDgLgAQcB7gEAAAKDAqQDAQcBpwUCBwcDB5IFBwABBwHZAQEHAwcHiwUCB4sFAwcH/QQDB8QBuQMCxAEOAfwBBQcHigKPAwcCB4oCAaAFAZgCBAcOBwcFBwcHB8ICCQcHB8ICBwcHB7QCAwcOBwUHBwfXAhUFBwfQAhUHAgcHBQfJAgcOBwUHDrsCFRwCB/MCAgf6AgLsAg4DB/oCBwP6Age0AgQHB6QDgwICBwcCB6sDAqQDBwKkAwcBBwHmBQADBweyAwQHuQOYAg4BuQMCB7IDAgeyAwMHB6QDAg6dAwEOAQ4AAQcBBwEHAQ4CiAMHAQcBDgGuBQGBAwEHAwcHBwMHkgUHAw4V9gQCBwcDBw7eAgIODgIO0AIGFQcHuwKYAgcCMa0CAgcOAwcHBwYHDg60AgeDAgQHBw67AgADDgcVBBWYAgccAwcVnwICFZ8CAge0AgIVrQICnwIVAg60AgK0Ag4CB60CAq0C4AEBtAICB60CAgcHAwcHmAICBwcCB+oDAQcBBwADgwIODgUHgwIHBwcBmAIAAAIHBwIHnwICigIVAQcBBwGfAgMHmAIHAp8CBwOmAg6TAQIHrQICB60CAa0CAwefAgcBpgIBBwEHAQcAApgCBwIHHAIVBwIHFQACBw4AAAEHAQ4B4AEAAAHSAQIHBwMOB58CAQcCB8sBAssBBwIHywECB8QBAsQBBwIHxAECBw4DDq8BVAADrwFUBwADBwehAQIHqAEBBwKoAUYCBwcCoQEHAQcAAAAAAAEHAAAAAQcBBwADB1SfAgHzAgAAAkYOAQcBBwAABAcHOK0CAgc4AT8CB5gCApgCTQIHBwIHrQICB60CAa0CAAIHBwEHAQcBBwEHAQcBBwEHAQcBBwEHAAEHAgcHAgcHAgcHAgcHAQcBBwEHAQcBBwEHAgcHAgcHAgcHAwcHBwEHAgcHAQcBBwEHAgdNAgdGAUYCBz8BBwEHAQcBMQExAQcAAAAAAAEHAOYJnH/m/37+AAAAAPh//AEBnn/O/7n/DwAA8P9/+AMBn//5f//5BwAAAPz/zQcBz//z/37+fwAA5P//nQcCz3/+vzPOHwAAAPD/ewYB53/+f//z/wMA/OD//wQD8x//H/zD+QEA8P/g/wEB4x//n///PwAAAADA/wQC+Kf/z////wMAAPg/5wMB/LP/6////wAAAACAnQMBHvz/6f///w8AAP//5wAE/t8/9////w8AAAAAiAM1f/Dz//8AAAAAcP7//wcCH/79/z8AAAAAAPb//wQCD//9//8/AAAAAMz//wcBP/jz///9AwAA//f//wEHn/9//P/D/wHA//9/8AcFz//n/5P//wMH+///eQYC8X/+/37+//8f/OH//wEE/uf/P//n//9/8P/PwwME/rn/z////x/+w///fQID/v//6f/////PA///nwMF/t8/////////D374zwMB/u/48///////P5j/DwMEn/P/+Q8AAADwf+B//gcE//z/HADP///7AAAAnwcD8P8/APj3//9/fgAAAAApfz//DwAAAAAA+P//3wcC7///fwAAAAAA/P//jwcC/////wcAAACA////xwcB//D//P8AAAAA/j8G/gcv/////wDw////+Q/8vwcD+P/////7x/P4/xz4AQACgP////9//jz/+AcAAAADAPD///85//7+HwAAAAAl////AQAAAAAA/P//vwcC//9/HwAAAAAA////nwcB/P/5fwAAAADw////vwcB/////wEAAACA////3wcB/9//fwcAAAD8////nwcc////////AQD//////wQa8P////+f/3z/f/BBAgAB8P/////5//78//8HBwAB4P+f/4D/f8+f//8fBAABAP7////P//78/x8AAAABAP7////5/8/n/38AAAADAMD////8//jD/A8AAAABAOD////nf873/wAAAACIAfc/nB8AAAAA/P///D8HAf9x/h8AAACA////8X8GAf0/PP8PP/zP/////z8HAf/5/P8DAP/j/////H8GBMPP////A8//////5X8GLQD4//97//n//////wAAAQD+/z///z///x/+/wAAAgDA/z///4//////AQAAAQDAf/6Q/z///x8+AAAAMn88/wAAAAAA/v//z38GAcfvfwAAAACA////n38GAsfP/38AAPz/////yX8GAfPz8Q8AAPj/////f34EAvn78P8H8P//////f/4EAvz5/wwAwD/+/8f///EEAoz8f/4H/P///////8cBBD+f//8B/v////8H4P8HAR/+Az/g///8//wfz/8HKgDg5z+k45///////wAAAwAA/v97/5z/////AwAAAgAA4P95//z///8/AAAAAgAA+H9//vP//58fAAAAIcz+OQAAAHD//w3w/88BAnjfAAAAAPz///cP9j8AAf7PAAAA8M////sH5P8BBA///w/8n////+//h/8HAo//BwAA+ON3P57/h/8HAcn//wPH/8MnP7////gHAu///wH+/////7////8HAv//88D////9/M/+//8HAv+BP/D////5/P/4//8HA/z/D/7//+fP+f/P//8HAvv/B////4//AeD///8HBPv8wR/8////5/////8HAwAAkP//////Z/z///8AAwAA/P///////////38AAQAAgP////9/7If//w8AAwAA/n/8/3/83////wcAAwAAAP79//zn3///PwAAAQAA/Of///ef/////wAAAwAAwP8H/q8/////BwAALg8AAAAAgP/5/rn/h/8HAh8AAAAA+P/+/Wf+/+MHBf/wP/z//8/P+f/5//8HBAAAAPj/Mfj/8P/P8P8BAwAAAAz+////5/9/438AAwAAAPj/////P////x8ABAAAAAD8//////j//wEA";
  }
});

// src/nav/donnees/sables.js
var sables_exports = {};
__export(sables_exports, {
  default: () => sables_default
});
var sables_default;
var init_sables = __esm({
  "src/nav/donnees/sables.js"() {
    sables_default = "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AAYBAAYcAAYBAAYDAAYAAAYIAAYUDAQlCwIeAQgKARA6EhALABoYAAqeAQMWSAU8AAAaOwAaHQcYgAIU+wrzBAoUiQEEGgAAGgAFDgwGGgsAGgABGgACAAABGgACAAAFDAYEGgUJDiQKDCMJFCwKBisJFBgKBhcHDggIBgcABgAADgAABgADCAUHOCECAAACGg4GHhoJOJYBCA4TAgofByIpBAYACCAtBQYABgAACwIAAgYACAAABgIADQQEBgADBQYEDAADBQYuAQKcAQIASwYAfQkC5gICAEsEAJkCAgAABwK4AwECnAEEANMEBQLwBQ4A7wUPAowGCAKLBggEAAcCAAgEAAsCAAgEAAYAAA0CAAgEAAYAABECAAYAAAYEAAsCAAYAAAoEAA8GAAYAAAYAAAsGAAYAAAYAAAYAABEGAAYAAAYAAAYAAA8GAAYCAAYAAAkEAAYCAAUEAAwAAA0GAAYAAAYAAA0GAAYAAAgAAAQIABECAAYAAAYAAAYEAAsCAAYAAAYGAAECCQuSAVoBEC8BJuMEACTNCQYQMgUCLAAQwAQQBPgCAAI9AgC1AQUCqAUCAF8EAqMBBwLWBAYAyQELBJwBBgK0AQUEBAMGTgwYcwkSXAEaJgQqJCLvCJ0CAAYAAAYAAA4AAAYAAAYAAA4AAAYAAAYAAAYAAAgAAAYAAAYAAAYAAAgAAAYAAAYAAAYAAAgAAAYAAAYAAAYAABoAABoAABoAABoAABgAABoAESQADBoABzgADhIYCwwuBhocCx4MCBgJBAIPCxQ3BgwbAQQADAYKDwIACAAABwYACAAACAAAAAgACQIACgQACQIACgQACQIACgQADQIABgAABQgABgAABgAAAAYACwIABgAABgQACwIABgAABgQACwIADAQABQQABQYABgAAAgAABAAACwYABgAABgAAAQYABgAADQQABgIABgAACwQABgIABgAACwYABgAABgAADQYABgAABgAABQYABgAADQQACAQACAAADwIABAgABgAABQYABgAABgQACwIABgAABgQACSgOACIiBS4CBm7/DQoWHAIGZgUEHQUGrAIAAioFBBACAloBAsYBBgq+AQAKoAQACJwBAQRmBAKlAgcCsAMIDhkAFpIBABQDABo1ABoUABpEDJ8JpQIAGgAAGgAAcAAABgAABgAADgAABgAABgAADgAABgAABgAADgAABgAABgAADAAABgAABgAADgAABgAABgAAEAAABgAABgAGBAAFAgAABgAABgAABgAABgAIAAAHBgAABgAABgAABgAIAgAHBAAABgAABgAABgAIBAAHAgAABgAABgAABgAABgYIAAQDBg4BBj4GAh0ABhIABgoBCAYABgAABgACBgoDCAAABgAABgACBgABCAMABgUABgkCBgcBCA8ABhkMAAoLBiMGAAoFBg0KBgAJAgAABgoGAAAGAgALBAAKAgAJBgAGAAAGBAALAgAGAAAGBAALAgAGAAAGBAALAgAGAAAIBAANAgAIAAAACAALAgAGAAAGBAALAgAGAAAFBgAGAAAMAAARBgAGAAAGAAAGAAALBgAGAAAGAAAJBgAGAAANBAAIAgAKAAAJBgAKAAAPBAAGAgAGAAALBgAEAAACAAAIAAANBgAGAAAIAAAPBgAIAAAIAAAPBgAIAAAIAAANBgAGAAAIAAAPCAAIAAAIAAAPBgAIAgAIAAANBAAGAgAIAAANBAAKDgkJCgoGCA4HEAYSBgQABgMNIggMbKsCAhiFCAUEnQECAB4HBIUBBgImCQR/BgQSBQInAAYQDtwC0A8WtwqdAgcaPwAaAAQOHAMaGwAaAAAUAAAGAAAUAAgCEgcEEQAGAAAaAAAaAAAYAAACAAAYAAACAAYAAwUYBAACAAEaAAEaAAAaAAAEAASuASYCAAAGAAQJAg8FEBkIBAoHBAAKAgAJBgAKAgAJBAAOAgAHAgAFAgAOAgAHAgAFAgAOAgAFAgAFAgAOAgAFAgALAgAGAAAIBAALAgAGAAAGBAANAgAGAAAMBAANAgAGAAAFBgAGAAAGBAALAgAGAAAGBAAPAgAGAAAKBAALAgAIBAAGAAANAgAIBAALAgASAAALBAAGAAAHBgAGAAAGAAAJBgAGAAAGAgANBAAGAAAIAgANBAAGAAAFBgAGAAAGAAALCAAKAAALBlYKAFUGAAARAgAIAAABAgACAAABAroBAQLDAQIAAAIAAAEEAAgCAAcEAwAGBgAGEAAGCgAGBgAGCAAGAAUCChIGFREMCQAGAAAGABICAREEAgAGAAAGAAAGChIEAhECCAAGAAAGAwAGGxIEEhECLQAGGwAGFQAGAwAGERIARhEG4wEABg4ABk4QBFYPAiEABgcABgQQAvUCDwTmAg4CnQQDBBwJApIBAASjAgAE+wEABnUCDucCBgJZCAArBWr2DgXoAS0cnwu4CgFo1QoGOMoEAARNAQJRAwRlAQafAQUGhQEMIm4NGoECDh6iAQI4YwAIWA8UtQESGBMBBAMAOAkNGh0BGh4ADAAQDC4FGhgAGjIHGjIAGh4AGgQAECAQMt8BBwQLBgIADQQKCAAJAQYKBQIADAQACwIABgAAAwgABgAACAIADQQABgAACAQACwIABgAACwIAEgQAEQIABgAABgAABgQADQIACAAABgQACwIABgAACwIAAgYABgAABgIACwQABgAABgIACwQABgAACAIACwQABgAAAAYABgAACwIAAQYABgAABgAACwYABgAABgAABQYACAQABwQACAQABQIABQIACAQABQIABQIACAQJAAIAAAQABwIACAQAAAYIBgICAQYGBgAAAQYaDQYACKACJgJoBQkKmgEQQmEDGhUNGigYhQumCwP6AqUMDkwRAAQADRILAAIABAwKBC5QAwYAAl54CiIrAgYXAAYTAAIFAQQHCwQfBgAEAwYLBQINAAYRBggFBAQAAgAAAgAABwILCgIKAgAADRYHAgQAAAIAAAoABgAABQYABgAABQYABgAABgAACwYABgAABgAAEQYACAAABgAADQYABgAACAAAAQYACQIADAgACQIADAQADQYACAAABwgACAAACAAJAwgACQIABgYACAATDQIUCAQFBgAREQQYABAKAhQIAAYOAQYYAAYBAAYSBAgKAQYcAAYNAAYlAggZAQYPAAYLAAYPAggDAQYXBgQCBQIJBgQHBgALAQYEBgIhCwIcCAQFAAYVAgoVBwQBCAIFAAYLAAYLAAYJBwYBCAAFBxoTChpAEQLdCgo88gsCFgMDGg0BGgYAGgIAClYCFkcAGgQBEBACCg4SwwrICQPiAosJAQILEjSTAQMWHAAECgAGCQ0aDgI2IBBU8AEABgkFAg0GBAAFBg8GAAYHBhMGAAIJBgsGAgIHBAkGAggFBAcABgAEBgUCAgQHCicBEC8MFgMAKlsHEBIOCBMFAg0FAgAMAggFAgUFAgEFBAACDAAGBgADDAAAEAEIBA8HDh8GAh0FBBYMACkFAgoFAiIEDAAIGikCMDAAGk8RIhgABgYCJD8BBg8ABgUGAgQFBAcABgAABgAABiAGBA8FAhwEBg4BBssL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BwG2AQG2AQG2AQK2AQcBBwEHAa8BA7YBkQIOAq8BtAICrwG7AgKvAQcCBwcCrwHCAgGoAQHxAwIHmgEB+AMDmgEH3gIBoQEBoQECB5oBA5oBBwcBoQEDB68BBwG2AQK2AQcBtgEBgwIBigICB5gCAAEHAZgCA58CDgcCtAIHAge7AgG7AgLCAgcC0AIOAQcC1wIHAd4CAt4CBwIH3gIEB9cCB70BAd4CAgfXAgHXAgGiBAMHyQIHAdACAwfJAgcC0AIHAgfJAgEHAQcBBwEHAQcBBwEHAQcBCQABBwGDAgEHAQcBBwHuAQEHAaQDAQcB2QEEBwcHvQEDB8sBywEDB8QBBwHEAQIHxAECxAEHBAcHvQEHAQcCvQEVAQcB0gEB0gECBwcBywEBywEDB8QBBwHLAQLEAcsBAge9AQK9AcsBAb0BA70BBwcBywEDB8sBrwEBywEDB/MCBwMHvQG2AQG9AQG9AQG9AQHLAQIHywEDxAEHBwIH0gEC0gEHAwcHBwYHBwe9AQfLAQMHB70BAQcBvQEEB8sB2QEHAcsBAwfEAQcBywEDB8QB2QECxAEHAssB2QEDB8QB5wECB70BA70B7gEHAasDAasDAa8BA68BgwIOAb0BAcQBAeABAgfgAQLgAQcB9QEBBwIH5wEC5wGDAgHqAwIH4AEC2QGKAgEHAQcCB70BAr0BDgMH0gGmAgMH2QGfAgHZAQMH0gEHAdkBAtkBBwLuAQcB/AEE/AEHBwcFBwf1AQcHAgeDAgKDAgcBkQIBBwEHAYMCAYMCAYMCAQcBkQIBBwEHAQcBgwIB6AQDgwIH3gIEBwcH/AEFDgfuAQ4HAQcBBwLuAQ4CB5gCAZgCAp8CDgMHpgIHAq0CBwIH1wIBBwHQAgIHyQIDB8kCBwHQAgHeAgH6AgUH8wIHBwcEBwfsAg4GBwcH5QIHBwIH8wICB/MCAfoCAgf6AgABgQMBiAMBBwEHAQcBmQUBBwHlAgEHAd4CAwfeAgcD3gIHBwMHBwcEBwcH0AIBDgMHDsICBAcHwgIHAQcDB8ICBwPCAgcOAwflAgcCB+UCAgcHAwfeApgCAf0EAgfXAgMH0AIHAdcCAgfeAgEHAQcBBwEHAAHCAgHJAgMHwgIHAcICAgcHAg67AgEHAAEHAcICAcICAcICBQcHtAIHmAIDBwetAgQHBwemAgIHrQIDB6YCBwKmAp8CAgemAgABpgIBBwGfAgGfAgLFBAcBrQIBrQIDBwefAgMHnwIHA58CBwcEDgeRAp8CAQcDBwcHAwcHBwEHAwcH/AECB/wBAvwBDgMHB6kEAQcCkQIHAgeYAgKYApgCAgcHAZECAAEHAYMCAYoCAgeiBAP8AaYCBwH8AQEHAfUBAgefAgABBwGYAgUHB5ECB58CAgeKAgKRAgcBtwQBkQIBkQIBBwKRAq0CAQcBigIBnwIBpgIDBweYAgUHmAIHB7QCAZ8CAwcHBwQHBweKAgEHAQcBBwGDAgOYAgfJAgIHkQIBmAICmALQAgGYAgEHAZECAZ8CAu8EBwEHAQcBBwGRAgQOB5ECDgQHB5ECDgIHBwIHmAIBmAIEB5ECDg4EBweYAgcCB5ECAAG0AgHKBQGtAgOtAgePAwEHAbQCBAemAgcHA60CBwcCuwIHAsICBwHRBQMOtAKWAwEHArQCBwMHB60CAQcBBwGmAgHJAgMHwgIHAdACAgfXAgPXAgfzAgEHAQcB0gUEDrsCB4EDAgfCAgK7AgcEBwfCAhUFBwcOrQIVAwcOwgIEDgemAhUCBwcBBwHCAgIH+gIB+gICBwcCB4gDAAKIAw4DB5YDBwIHlgMBlgMBBwEHAo8DBwOIAwcHAQcCB4gDAwcH+gIBBwGBAwEHAwfsAgcD8wIHDgEHAo8DBwIHBwMHBwcCBwcDBwcHAwfzAgcDB+wCBwIH7AICB4EDAYgDAoEDBwIHBwMH+gKDAgIH8wIC8wKRAgMHiAMHAYgDAweIAwcBjwMDBw4HAwcHBwMO8wIcAQcEgQMOB4oCAgmWAwIJBwEQAgkqARkCChABCgABCQABCQEJAQkBCQADBwe0AgMHuwKtAgG7AgIHrQIAAeEEAa0CAQcBpgICnwLJAgHoBAGYAgEHAQcBigICigIHAQcBmAIBBwHaBAIHBwEHAQcBBwH8AQGKAgMHgwLJAgKDAtcCAooCBwUHB4MCBwcAAYoCAgeDAgIHgwICgwLXAgMH/AEHAYMCBAcHB5ECBAcHkQIHAwcHBwIOigIBBwACB5ECAAKnAggCrQIHAbQCAcICAcICAcICAdACAQcCwgIHAQcBBwOtAgekAwEHAQcBpgIBBwIHrQICrQIVAtACpAMDyQIOpAMCB9ACAwfQAgcB1wIDB94CsgMDB9ACBwMH0AIHAtcCzgMCB9cCA9cCBwcDB5YDHAUHBwedAw4CDgcCB6sDAgcHAAGIAwIOjwMDBwfbBwABCQEHAQcBCwAC7AIHAgflAgHbBwHlAgIH3gIAAd4CBAfzAgcHBPoCBw4HApYDBwIHlgMDlgMOBwEHAQcBBwHiBwQHBweIAwQHBweBAwMOB4EDAAEHA4EDBwcCBwcCnQMHAqQDBwIHpAMDB6QDBwKkAwcCB7kDAge5AwG5AwLHAwcDBweNBAEHAQcBBwEOAswEDgEHAQcBBwEHAQcAAg7aBAQHB9MEDgIHDgMHBwcCBwcBBwADzAQH6gMC6AQHAugEDgL9BAcBpgkBBwH2BAEHAQcBBwEHAwcHBwIHBwMHB8UEAgfFBALFBAcCB8wEAcUEAgcHAwcHtwQEBwcHqQQCB7cEAQcBvgQCDr4EAw4HBwMHBwcBBwIHBwMHmwQVA5sEBw4BxQQBxQQCB9MEAsUEDgLMBA4CB9MEAtMEDgMH6AQHAgfoBAEHAAIH2gQB0wQDBwfTBAEHAAIIHgEIAQgCCBIB9wQBFQELARcBBwEOAQ4BBwEHAQcBBwEHAQcCBwcCCZQEAgeNBAEHAgcOAQcAAAEHAQcBBwEJAAMO/wMOAgcHAwcOBwIHBwEOAQcABAfqAwnAAwACB5wEAAIHmwQAAbAEAwcHogQBBwACogQHAaIEAakEAakEAgeiBAKiBAcBBwGiBAEHAQcDB40E7AIBjQQBjQQCBw4GBwcHBw7/AwIOBwIHFQMHBwcDBwfqAwMH6gMOAAIHBwH/AwMHBwcB/wMBBwH/AwGGBAGGBAIH/wMAAwcH8QMBBwEHAQcCB+MDAQcAAgfcAwELAQsBBwEJAc4DAweyAwcBCQEJAAAGBwcOnQMjFQUHBwfVAwcCBwcB4wMDBwcVAg7VAwEOAQcBBwEHAQcAA8ADBwcDBw65AwMJBw4BEgIOKgEQAhwOAQkBCQABBwABBwIHDgIHBwAAAwfeAtACAd4CAt4CBwHDBQHlAgIH5QIC5QIHAewCAuwCBwEHAQcB5QIDBwcHAgcHAgcHAwfJAhwCyQIHAQcB5QIBBwMO0AIHAQcDB8kCDgMHwgIVAwfQAg4C0AIOAeUCAQcB3gICB9cCAtcCuwIB+gIEB8kCBxUEBwe7Aj8FBwcH5QIHBAcOFdACAwcH5QIFBwcHBwcCDgcCBw4DBwcHAQ4BBwEHAcICBAcHB6YCAwcOnwICBwcCB9ACAgfQAgHQAgLQApgCA9cCBwcCB9cCAAEHAdcCAgfXAgLXAqYCAdcCAgfQAgLQAgcB5QIDBwcOAwcHBwEHAg7CAgPJAg6RAgQHuwIHBwLJAg4CBw4CB9cCAwcHyQICBwcCBwcBBwHaBAG7AgG7AgO7AgefAgG7AgIVDgIHFQIV3gICDg4AAQcAAQcAAQcBBwEHAQcBBwEHAQcBBwACkQIHBAeRAtACDgIHigICB4MCAAGDAgEHAYMCAqYCBwGtAgIHBwEHAegEAZgCApECDgMHBw4EBwcHBwIHBwQHB/UBBwIH/AEDB/UBBwP1AQcOApgCBwMHmALsAgGEBQKfAgcBpgIDCA/XAgMH1wIHAQ4CDskCARYCDgcCBw8CBwgBBwEHAAHJAgLJAgcByQIC1wIHAAHeAgEHAQcBBwIHBwIHuwICuwIHAQcByQIByQIBBwHJAgIHyQIDBwfJAgMHBwcCBwcCBwcDB60CDgOtAgcHAwfXAgcDB9cCBwPeAgcHAgfsAgIHBwEHAeUCAwgOiAMCBwcCBxUCB4EDAhzlAgIHFwEJAQcAAQcAAgfeAgEHAQcBBwEHAAPJAgemAgMHwgIHA8kCBw4DB9ACDgMH0AIHAdcCAYQFAdACAgcHAgcHAgfQAgLQAgcB1wIB1wIB1wICB8kCAdACBQcHDrQCmAICBwcEBwcHwgICBwcDBwcHAQcBBwGmAgKfAgcEB6YCFZECAge0AgEHAbsCAQcBtAIBBwG0AgQHB8kCDgQHBwfJAgIOyQICBw4CDgcCBw4CBwcBBwAEDgefAgcCDqYCAAAEpgIHpgIOAwefAgcCB58CAgcHAwcHBwEHAQcAAQcBBwEHAZ8CAgeYAgKYAgcB0wQBmAIBmAIDB4oCuwIDkQIHrQICBwcDBwcHBQcH9QEHBwEHBAfuAQcOBQfuAQ4OBwMHigIHAqYCwgIBnwIBtAIBuwIEBwetAhwEBwfCAg4DBwcHBAcHtAIOBAcHBwcBDgIHBwEHAAQHB6UGDgEHAAOmAgcHAgetAgADB8kCDgIH0AICBwcDBwcHAQcCB7QCAAG0AgIHrQICrQIHAcQIAcQIAge7AgEHAgcHCAcHFQeKAhwVyAYDBwcOBAcOB4oCAgcHAQcDBwetAgYHgwIODg4HAwemAhUCpgIVAQcBCgIH4wMB6gMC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Aw4HDgQHDgcHAwcHBwYODtMEBwcOBA4OBxUCDuEEAg4HBxUHDrAEBw4OAgcVAwcVHAMVB9MEAsUEDgIVDgMHDg4CB+8EBQcHBwcHBA4HB5QEAgcHAwcOBwQHBwcHBQ4HDqkEFQMHDgcEBwcHBwcOBw6UBBUVBwMHDgcEBwcH0wQGDgcHmwQHFQIHHAIHBwUHDgcHmwQFFaIEDhUHAwcHBwMHDgcEBwcHBwUOB5QEDg4CBw4DBwcHBgcHhgQODhwEBwcHlAQHBwcHjQQcFRUEBwcHogQEBw6bBBUDBwcHAwcHBwEHAgcHAQcDBwcOBAcHmwQHBAcHlAQHAgcHBAcHHPEDBAcHFfEDBAcHB/gDBAcHB/gDAwf4AwcEB/gDBwcD/wMHBwPmBQcHAwf7BQcABQeCBgezBgcCB8MMAAGCBgKCBgcEBw77BQ4DB4kGDgEHAQcBiQYCB4IGAASQBioODgIH5AYCB90GAgfdBgMHB88GAg7IBgMHBwcBBwIHBwEHASMDBxWXBgIHDgEHBA4HiQaABwEHAQcBiQYBBwEHAQcDBwcHAgcHAwcHBwMHBwcDBw4HBAcHBwcCDgcDBxUHBAcOB9gFBQ4HFbwFBwEVAwcHBwS8BRUHBwMHFQcCDgcDFa4FBwQHB64FBwAEDqAFBwcCI4sFBQ4VhAUHBwMHBwcEBwcHkgUDBw4HBQcHBwf9BAUHBw72BAcEBwcH/QQCBw4FBwcHB+gEBQ4H6AQHBwIHDgMHB/0EA+8EBw4BBwEOAQcCBxUBBwEHAQcCBxUBBwEHAQcCBxUBBwEHAQcDBxUcAwcHBwMHBwcCBxwDBwcOAgcHAwcHBwMHB40EAwcHDgMHhgQHBAcH+AMHAwcH+AMDBwcVAQcBBwIHBwIHBwQHB9wDBwLcAwcGB9wDDgcHBwWNBAcODioBlAQC9gQOBQeSBQ4OBwEHAgeCBgIHngYABAeQBg4HBgcHkAYHBwcFB5cGBwcHBJ4GBwcHAfkGAwecBwcBowcFBweVBwfHAwMHlQcHAgecBwMHjgcHAZwHAZwHBQcHxgcHBwMHB80HBAcHB6MHAgcHAwcHBwIHBwMHBwcCBwcDBwcHAgcHAgcHAwcHBwEHAQcBBwEOAQcAA/IGBwcBBwEVBQcOB+QGFQQHBwcHBAcHBwcDB+QGFQIHDgIHBwEHAgcHAgfdBgMHB88GBAcHB8gGBQcHDroGBwMHBw4FBwcHB7MGAg4HBQcOswYHBwMHB7oGAgfrBgMHswYqBN0GBwcHBAfkBgcHA+sGBwcBBwACBw4CBwcCBwcDBwcVAQcBBwEHAQ4AAQcBDgEOAQ4BDgEOAQ4BDgEOAQ4BDgIOHAABBwEHAQ4DDhWgBQMHBxwCBw4CBwcCBwcFBwcHiwWyAwIHBwQHBwcVAwcHiwUDBwf9BAQH/QQOnQMBBwEHAgccAQcBBwIHBwMHBwcDBwccAAEHAgcVAwcHDgMHDqkEBQcHBw6UBAQHBwcOAgeiBAEHAgcHBAcHB5sEAwcHBwMHhgQOBAcH+AMOAgcHBAcHmwQHAgcHBAcHjQQHAwcHlAQEBweUBJ0DAwcHjQQDB40EBwIHjQQBBwEHAQcBBwEJAAHqAwQHB9wDBwMHB9wDAgcHAgcHAgcHAgcHAQcABAfAAwcHAc4DBAfHAwcHAg7HAwEHAAMHzgMxAwcH8QMDBw7jAwMHBxUDBwcOBAcHB84DAwcHBwIHBwEHAAQHwAMH6gMDB8ADBwMHuQMOAAUHDrIDFQ4EBwcHBwIOBwMHwAMOAQcAAccDAwcHuQMHBw4HpAMHDtUDAwcHBwAEBwsHBwEVAAMHDo8DAAMHB6QDAgerAwQHlgMHDgEHAQcCB7IDAgerAwGyAwGABwKrAwcDB50DDgOkA84DDgACBwcBBwEHBQcHBweBAwEHAwf6AgcC+gIHAQcCB5YDAgedAwMHlgMHAp0DBwKkAwcDB8cDBwHOAwYHBwfOAwcOAwfcAw4BBwHjAwIH+QYCB9UDAwfOAwcDBwfHAwMHxwMOAgfxAwUHBw7VAwcDBwcHAw7cAwcDBwcHAQcBBwHAAwPjAwcHAgfjAwMH1QMHAuMDBwQHDgfHAwQHBwcHAuoDFQIHBwEHAAHqAwLqA5YDBQ4HzgMHBwEHAgcHAwfOAwcGBwfHAwcOpAMDBwfqAwYHFc4DB48DBwEHAgfcAwEHA9UDjwMHAAHOAwHVAwQHxwMHFQTHAwcHFQIHDgIHBwMHB+MDAgcHAgcOAwcHBwMHB7kDAQcCuQMHAQcCB+MDAeMDAgfqAwHjAwEHAQcDBwfOAwMHBwcDBwfAAwEHAAMHB7IDAwcHqwMDBwerAwMHB6QDAgcHAwedA8ICAZ0DBAekAwe0AgADBwe5AwIHBwMHsgMHAwcclgMDBwcOBAcHB48DAgcHAQcBlgMCB6QDAQcABAeWAwe0AgGdAwMHlgOtAgGWAwIVpAMFBwcHB4EDAg4HAgedAwEHAAKWA6YCAwePAwcDBweIAwIHDgMHB/oCBAcH8wIHAwcH8wIDB/MCDgXzAg4OB60CBI8DB60CFQAAAQcEBwcH7AIDBwcOBAcH5QLJAgIH7AIDB94CDgPlAg60AgIHBwEHAQcCBxUBBwEHAQcCB8kCAAEHAcICAQcBwgIBwgIBwgICwgLXAgIHuwIDB5kFDgK7AuwCBgetAgcOBwcEBwfCAg4DBwcHAwe7Ag4BBwGmAgGuBQUHB60CB/oCAge0AgIHpwUBtAIEB6AFBwcCtALzAgOmAgeBAwYHDgeRAgcHBAcHBwcCDgcCB58CAQcAAqYC+gICB58CBAcHkQIHAQ4FDgeDAgcOAQcCB4oCA4oCBwcDB6YCFQSmAhUHBwMHwgLsAgIHuwIDB7QCBwIHuwICB60CArQCBwG7AgEHAcICAdACAdACAdACAtACBwPXAgcHAewCBAcH+gIOAgeIAwMHDskCAgcHAgcHAQcABAfzAgfJAgLzAgcD8wIHBwQH+gIHyQID+gIHBwUHBwcH5QIEDgfsAg4BBwEHAfoCAvoCBwIH+gIEBwfsAvMCAwcHDgQHBwcHAgcHAwcH1wIB3gIDFcICDgMHBwcCB+wCAwfJAiMDB94CDgIH7AIC5QIHAuwCBwMH5QKBAwEHAeUCAgcHAwfeAvoCAAEHAQcAAckCAdACAd4CAwfXAgcB3gICB98FAgfXAgIHBwIHyQIABQcO1wIOlgMCBwcEBwcHBwEOAgcHAQcAAtACDgQHyQIHBwAC0AIHAwfJAgcDB8kCBwIHyQIDB8kCBwIHyQIDBwflAgPsAgcHAAIH7AIC7AIHAvMCjwMCBwcEBwcHBwEOBAcH0AIOAgfQAgLQAg4CB+wCAwflAgcCB+wCA+wCBwcCB/MCAvMCBwMH+gIHAYEDAoEDBwGIAwEHAAQHB/MCBwIH+gIAAwfzAgcB+gICB50DAAMHB7kDBAcHBw4CDqsDAwcHBwEOAgcHAQcAApYDBwQHjwMHkQICB4gDAo8DBwMHiAMHAo8DBwIHiAMDB4gDBwOPAwcVBAcHlgMVBQcHBw6PAwIOnQMDBwcHAQ4CBwcBBwAEB4EDBwcCjwOKAgKPAwcDBwcOBAcHBwcBDgQHB/MCFQIH8wIC8wIVAgegBQQHkgUHBwIHkgUCB/MCAvMCpgICB/MCAwfsAgcBBwK1BQcBBwHlAgPeAgfQAgHKBQMHB9ACAQcAAQcByQICB9ACAQcAAQcBBwEHAAQHBw6mAgMHBwcCDqYCAwcHBwEHAQcBmAIBmAIDB5ECuQMCygUHApECuQMCigIHAgeDAgIHgwIBgwIEB/wBHJYDBwcOB+4BDg4HBQcHBweKAgIOBwMH/AEVAQcABQeDAgcHnQMEB/wBBwcCgwIHAgeDAgKDAgcCBw4CBwcDDucBBwAD7gEHBwKmAgcB0AIBlwYCyQLHAwHXAgPQAgcHAewCAaUGAgfeAgEHAAIIsgMCBwcBBwACqwOPAwKyAwcCwQYHAcEGArIDjwMEDg4OgQMFBwcOpAMVAgcOAw6kAxUDBwcHAQcBBwAEB6sDBwcDB6sDBwGyAwIHqwMDB6QDjwMCBwcCBwcBBwIHDgIHBwMHgQMOAqQDBwIHpAMDnQMHDgEOAasDAQcBBwIHDgUHB4gDBwcFB4gDBwcHAALHAwcCB8ADAccDAQcCB7MGAQcAAbIDAbIDAc4DAQcBBwEOArkDBwIHBwMHBwcCB8ADAwcOqwMEBwedAw4CB6sDAQcBCAEIAQwAAgeIAwACB4EDAYgDAoEDBwKBAwcDBweIAwQHBweBAwQHDo8DFQQHBwcHAg4HAweIAxUBBwACB48DAgftBQMHiAPlAgGIAwKIAwcDBwcHBAcH8wIHAgcHBAfzAgcHBAf6AhUOBAfzAhUVA5YDBwcDBweWAwUHiAMHB7QCAZYDAQcBBwGIAwIHnQMBBwEHAQcCB48DAQcBCQABgQMC+gIHAQcAAfoCAfoCBAcH7AKKAgEHAfYEAgfsAgADBwcHAQcBBwEHAgfJAgAB1wIB1wIC3gIHAwfXAgcC3gIHAd4CAgfXAgMH0AIHAdACBQcOB9ACFQUHBwcH3gICDgcDB9ACFQEHAALeAgcC5QLLAQMH3gLLAQHeAgMHBxUFBwcOB60CARUDBwcHAwcHtAIBBwEHAgeiBAMHmwQHBQe0AuABBwcCtAIHAQcBCQEHAQcBnwICBwcDB4oCBwKRAgcAAf8DAYoCAf8DAAKDAgcBBwAB/AECB/UBAQcAAe4BAgfnAQHuAQMH4AEHAucBBwHnAQMHsgMHAwfZAdkBBAcHywEHBAcOB70BBAcHBwcCDgcCB70BAQcAAgePAwHEAQLEAQcDFbYBBwIHDgMHB8QBAwe9AQcBxAEDB+cBBwPnAQfEAQLuAQcDB+cBBwPnAQfEAQEHAe4BAAHuAQAAAgfZAQAEB9IB5wEHA9IBB+cBAdIBAtkB5wEBBwEHAQcBxAEB0gEDB8sBBwHSAQHSAQHSAQMHBw4BFQQHBwe2AQQOqAEHBwEOAbYBAgfEAQLEAQcCB70BAsQBBwIHxAECB70BA70BB+4BAeABAeABAecBAecBAecBBecBB4oCBwcC5wGYAgMH4AEHAecBAQcC7gEVAfwBAYYEAwfuAQcB9QECB+4BBQcO2QEHkQIDBwcHAgcHAwcH0gEBBwLSARUCB+4BAu4BBwIH7gEC7gEHAfgDAwfnAQcDB+ABBwQH4AEHgwIDB+ABBwHgAQH1AQEHAe4BAfUBAfwBAfwBA4oCBwcCkQIHBAcHB4MCAQcCB4oCAooCkQIDBw6KAgMHB4oCAwf1ARUBigIEB5gCgwIHAZgCApgCigIDBw4HBQcHBwfuAQUHBwfuAQcBBwEHA/UBBwcDB4oCigIBigICB4MCAoMCkQIDB/wBBwKDAgcCB4MCAQcBBwH8AQABBwH4AwHnAQIH5wEAAZgCAweRAg8CB5gCAAQHgwIHBwIHigIAAooCBwKRAvwBAZECAgcHAoMCFQGRAgEHAQcBgwICgwKDAgKKAgcEBwcO7gEEBwcH7gECBwcDB+4BBwACigIHApECkQIBkQIDB4MCBwIHgwICgwIOAAEHAYoCAYoCAQcBBwEHAQcBBwIH5wECB+4BAe4BAg7uAQQH5wEHBwH1AQH1AQMH9QEHAfwBAfwBAgcOAgcHAgfuAQHnAQH1AQIH7gED7gEHBwGDAgYHBwfnAQcHAQcCBwcDB+4BBwPuAQcOAgeKAgKKAgcCkQIHAZgCAZgCBAeKAgcHAZgCAZ8CAeoDAAEHAQcBBwAEBw7uAQcEDvUB7gEHAAIH7gEB4wMEBwfgAfwBAecBAucB/AEB5wEBDgEHAAADBwfZAQPZAQcOAecBAwfgAfUBAeABBgcHBw69AfUBAQcDBwcOAwcHBwEOAge2AQAAAr0BpgICB7YBArYBBwG9AQK9Aa0CBAevAQcHAwevAQcCtgEHAcsBBQcH5wEHtAIFBwfnAQetAgIH7gEC7gEHA/UBBwcC/AEOAAIH/AEDB/wBBwMH/AEHAwf1AQcDBwfgAQUH7gEHrQIHAvUBtAIC9QHCAgEHAQcB5wECpgIVAge0AgK0AqYCAbQCAAIHzAQBrQICB58CAQcBnwIBrQIBrQIEBwe0AgcDBwe0AgIHBwIHBwIHBwIHrQIBrQIDB6YCDgG0AgMHrQIHAbQCAQcCrQIHAbQCAAUHB58CBwcDB6YCBwKtAgcCtAKRAgO0AgcHAwe7AgcBBwEHAgetAgMHB58CAwcHBwQHB4oCBwIHBwQHigIVBwKfAg4CB60CBAcHnwLgAQIH/wMBpgICpgLnAQEHAZ8CAp8CBwEHAQcAAfEDAQcBigIFBweKAgcHBAcHigIHAQcBkQIFB5ECBwcHAweRAg4DBweRAgIHzgMABAeKAge9AQKKAgcBBwGKAgGKAgIHgwIEB4MCB7YBA4MCBwcDB4MCBwODAgcHAwcHgwIDB4MCBwADBwf8AQUHBwcHDgQHB+4BxAEEDg6dAwcCBw4CBwcBBwAB2QEC2QEHAeABAecBAecBAQcC2QHEAQHgAQMHB9kBAwcHnQMBBwEHAZ0DAwfEAQcBBwHEAQIHvQEABAe9AQfEAQHEAQHEAQHEAQKIAwcCB8QBAr0BBwIHvQEDB7YBBwHEAQMHvQG9AQO9Ab0BBwK9AQcCB8QBAcsBAgf6AgEHAb0BAb0BAb0BAAHSAQEHAcsBAwfEAQcBywEBywEDB8QBBwEHAcsBAqQDBwHEAQHLAQQHB70B5wECB70BAge9AQMHtgHuAQADvQEH/AEBBwIHtgECB7YBAAG2AQG9AQHSAQIHBwEVAQcB2QEC0gEHAdkBAdkBAdkBAdkBAecBAwfgAeABAeABAccDAucB7gEB5wEC5wEHAucB5wED5wEHBwMH7gEHAgfuAQLuAQcB/AEC/AEHAvwBBwGKAgEHAQcBBwABBwEOBAcH2QHEAQEHAdkBAwfSAQcB2QEB5wEB5wEB7gEB7gEDB+cBrwEBBwHgAQLgAQcDB+cBBwLnAQcC7gG9AQAB5wEB5wEDDo8DBwEHAZYDAwfLAQcCB8sBAgfLAQHSAQHSAQIHywECywEHAQcBywEBywECxAGvAQLEAQcCB8QBAQcDB7YBBwG9AQG9AQG9AQEHAAGvAQKvAQcCB68BAb0BAb0BAge2AQG9AQG9AQG7AgG2AQIHwgIAAcICAa8BAa8BAgeoAQKoAZMBAagBAagBAgeoAQGoAQEHAagBAa0CAAGhAQIHmgEBmgECDowBAQcAAYwBAAGYAgF+AYUBAwd+BwGFAQGTAQGTAQMHjAGMAQABjAEBjAEBBwGFAQEHAX4BmgEBmgEBmgEBtAIBmgEBmgEBmgECB5MBAAGTAQGTAQABpgIChQEHAYwBAYwBAZMBAZMBAQcBjAECB5MBAQcAAZoBAZoBAaEBAaEBAaEBAAGaAQGaAQGaAQMHmgEHApoBBwABBwGTAQGaAQABBwGTAQIHkwEAAgeMAQEHAAGFAQGFAQGFAQAAAXcBdwF+AYUBAgeFAQKFAQcBBwGFAQEHAAEHAXABfgABdwF3AYUBAYcBAQcAAQcBdwEHAAIHkwEBoQEAAWIBBwEHAAABVAEHAQcAAQkAAQcBBwElAQcBBwEqAagBAAIHBwABkwEBBwEHAQcBBwEHAQcBBwEHAQcBBwEHAQcBBwEHAQcBBwEHAQcBBwACB5MBAgeMAQEHAQcBBwIHdwEHAQcBBwEHAQcBBwEHAQcBBwEHAQcBBwEHAQcBBwABBwEHAQcBBwEHAQcBBwEHAQcAywt6APzw/B/+h//z8APgBQTPAICB+f////8ZGAAwD4gBAADw//////////8AAAACAACA/v///////xcAAAACAP6B/////////x/4BwAEAPwH9P///////wL+AwABB8Afnv//////n4c/AA4IAPAfBP//////D4L/AAACHwB+4Pz/////c+AHgA8BAwD/wPn/////OfAPAAwD8wBgAM7///8/B2AA8AwBfwDADwD///8PAD8A4A8U//8BPwCA/x8AwA/4/w8D//8HBAeA/x8ADgL+/w9UAADA/////////z8AAAADAAAA/v///////wcAAAABAAD4//////////8BAAABAAD+//////////8HAAABDMD///////////8/AAMBAA/s/////////38DDwAa/wf/AwCA/x8AAPwP/g8N////gf8ACAHwH/j//w8D////H/gBAAD4gf///w8C////D/wBkAD4A////w8B////f+ADAAB84P///w8B/////wMGAAAG/P///w8D/////wMAAAAA/P///w9lAADg/+////9//38AAAABAADA/vz/////8zcAAAACAAD///P//////P8PAAACAOD/+f////////l/AAABgP4///P//////M//FwABA9z///////////+/AwwC4P9//vn/////+ef/fwAVAPz//wEH/w8O+P//AwAED/7//z8g/EPA////Bw8b//////8BCAH4/////w8B//////8f8ID//////w8B/////z8AAADA/////w8B//////8DAAD8/////w8B//////8fAID//////w8C/////wcAAAAA/v///w8B/////w8AAAAA/////w80AAD8/9////+///8DAAACAOD9/9////+///97AAABAPz//7/////f////AwAB4P/7/9////+////9fwAB8P7/////////////9wAD8Of///////////9//gAC+P///////////////wEt////////Afj//////w8C//////9/YOD//////w8B//////8/AMD//////w8C//////9/AOD//////w8B/////38AAADg/////w9eAJz///7/////9/+fAwAD+PP//33////v+////AED/P///7/////f/////wMB/P///3/+///n/////wMC////////+fn//////w8C/v///////////////wcB///////9///7/////w8E///////P/z///////w8X////////b////////w8H////////n////////w8B////////B/7//////w8B////////AvT//////w8B////////A/z//////w8B//////8fAID//////w8C//////8fAID//////w8B//////8AAADw/////w8C/////38AAADg/////w8B/////w8AAAAA/////w8u///////9///7/////w8C/0Dww//3///+P/wg8A8Bfzj4D/5//OP/B//B4Q8M/////////////////w8C/////////////////w8B/////////////////w8B/x8A/v//n////weA/w8B/////////////////w8C////////9/7//////w8B/3/+////B/7////n/w8B////////Afj//////w8B///P//9/AOD//z///w8B///5//8PAAD////5/w8B//+f//8DAAD8/5///w8B//////8PAAD//////w8C//8//x8AAACA/8///w8B/////38AAADg/////w8B/////w8AAAAA/////w8C/////w8AAAAA/////w9U/////4+DDx8c/////w8B/wf8/3/8APDj//8D/g8B/+cBwP8/AMD/PwB4/g8B///7/38AAADg///9/w8=";
  }
});

// src/nav/donnees/tempete.js
var tempete_exports = {};
__export(tempete_exports, {
  default: () => tempete_default
});
var tempete_default;
var init_tempete = __esm({
  "src/nav/donnees/tempete.js"() {
    tempete_default = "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hgMCBgAABjADBicEAAABBgAPDAAm1QipAQ2GAeMBCi6RAQFOkQEJIgsOGp4BBTQkAhY5AQQ1BjI1CwwxDgBKDxBDBgQiBQITBgQ4BgASAQYWBgAAAwYAAgIADxAdCgweAQKgAQAOnwEDDDcAGhcBAiMMACgNEgwOHFkFBjQGAA4JBiwGABEFBiwA4AGGAggAhQEAHKQBBCg2CxBLClqGAQIGLAsEagYACQkGRAYABQUGDAIGABSPB40ECC5xCVghChqSAQYUhAEDBhUEFAcABg4LCC8OIJEBDRgnABouDAoOAwgNBwQADAIKCwIJBAAKBgQACQIJBgYKCAAADwQJCAQKCAAADwIACAQABQIADgAABQQABQIADAAgBQQfBQIADAAgCQYfBQQABgIABgAABQYABgAABQYABgAABQgJAgAKBAYACwIJDihPBQQdBgIcCwQ3BgAcCQYrBgBABQYNDBpmCwwUCg4MBxpkDIgBpQ8EEIYCBQKUAgECvAMBAoQDAQJGChKsBA0udBBABwEGDgIGFgMGLgAGFAIGAwUCEAMGCQYAAAsEAAYCAAUEABJW5AEFDgABYowFAQK0AQ7jCusIBgYgCA7JAQ0kogMOAgAFBAAGAAAFAtsBCAixAQ8ovgEAAlQCAlMMDgAABAACAuMBDxiKAQAIKhAI2QEPMPICBhjHAgoKTREWRBAGAAIGXwkeOQgaCQMUCgucAbQBBghTAiY3CBYKCQgEBgIACwQABgAADAAABQIABgQACQIABQIADAIACwQDBgAEBQYDBgAABgIABwYABgAABgAACwgABgAABgAACwYABgAABgAACwYABgAABgAACwYABgAABgAADQgABgAABgAADwYABgAADAAABQIACwQABgAADAAABQIACwQABgAACAIADQYABgAACAAADQgABgAACAAADQYABgAACAAABwYACAAAAQoJBgAACwYBBgACBgAAEQYnBgASAwYhCgYgBgoYCQoTARYeAgxABAIEAxgbBAIAAxgeCgIHCRiUAQYahQEADkcCBmkJQq0MCg6WBwUC9AEJCLIEEgqWAQMGFAQGJAkCBgoEAgUGBAYACwkGBQYACgsECQYCBwMGAQAGBAAGBgAGAQAGHAAGAQAGAwAGAAAGCAAGFAwEJQsCHgEICgEQOg5K8gEADAEAYmMNGowCGIcL1QQEAj8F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AQgBPwIJTgABBwF3AX4BfgGFAQGMAQEHAQcBhQEBjAEBjAEBjAEBBwGGAQIHkwEBBwABjAEBBwGhAQGhAQEHAZoBAZoBAaEBAqEBBwGoAQGoAQGoAQHzAgGhAQG2AQEHAQcBBwGvAQGvAQHzAgIHqAEBBwEJAAGoAQOoAQcHAcsBAQcB2QEDB9kBBwIH2QEC2QGhAQHZAQGBAwGBAwHSAQIHywEBBwEHAAG9AQIHxAEAAcQBAgfEAQACB70BAQcAAQcCBwcCBwcCB6EBAqEBBwGoAQEHAa8BAQcCDqEBAQcABAeaAQeKAgKaAQcBsgMCB7YBArYBBwHSAQEHAcsBAgfgAQAB/AEBigIBigIBBwGDAgIH/AEC/AEHAQcBBwH8AQEHAooCBwGRAgQHigIHywEBkQIB4wMCkQIHAZECAZECAdwDAgeDAgKDAtkBAgcOAYMCAgeDAgABBwH8AQIHigICB5ECAQ4BBwACB/wBAQcBBwAB9QEDB+4B2QEB7gEC7gEHAfUBAgcHAQcCI8QBAQcBBwEHAQcDB70B0gEBxAEBywEDB8QBBwLLAQcB2QECB48DAY8DAcsBAtIBBwHZAQEHAgfLAQABBwH1AQMH9QEHAQcAAgfuAQEHAQcCB9kBAAHZAQHZAQHSAQHCAgLLAQcBBwHeAgLEAaEBBQcHrwEHBwIHvQEBvQEBvQEBvQECxAGoAQHEAQQHtgEHqAECB7YBAeUCAbYBBAcHqAGvAQIHBwIHBwIHBwIHBwIHDgIOBwGMAQIHBwEHAQcAAXABcAIHhQEDhQEHBwQHB5MBBwUHkwEHB5oBAaEBAaEBAqEBBwGoAQKoAYwBAwehAQcBqAEBrwECrwGaAQGvAQGvAQGvAQGvAQEIAa8BAa8BAgcHAgehAQMHmgEHAQcBoQECB5oBBAeTAQcHApoBhQEBnwICB5gCAZ8CAYwBAowBBwQHjAEHjAEBkwEBkwEBkwECkwEHAbQCAZMBAZMBAQcBjAEBjAEB+gICB4UBAYUBA34H9QEDBwd3Agd+A3cH/AEBpAMCB4wBAZMBBAeMAQeRAgGTAQGTAQGaAQMHkwEHAZoBAa8BAa8BAecBAQcB4AEB/AEE9QEHB6gBAwf8AQcD/AEHBwGRAgMHB4oCAQcCigK2AQIHigICigLEAQMHigIHAweKAsQBAZECAZECAZECAweKAgcBkQICB4oCAYoCAcADAYMCAYMCAgf8AQEHAQcBBwEHAQcBCQAB0gEBBwHLAQEHAQcBiAMBBwGvAQOoAdkBBwIHoQECB6EBA5oBBwcEBweaAQ4BBwKaARUCtgEHAq8BDgEHAbYBBAe2AQcHAr0BBwQHtgHnAQcBpAMBtgEEB68BB+ABAq8BBwG2AQG9AQK9AdkBAbYBAbYBAcsBAdkBAecBAgfgAQLgAQcCBw4EBwcHywEFBwfLAQfSAQEHAcsBAwcH2QEDB9kBBwLZAQcC4AEHAeABBAfZAQcHAwfZAQcC4AEHAu4B0gED5wEH0gEB5wEBwAMB4AECwAMHAAHgAQEHAecBAecBAu4BBwEHAfUBAgfuAQLuAQcCB8cDAscDBwIH5wEC4AHnAQEHAQcCB8QBAsQBDgLgAQcCB9IBAgfZAQMH2QHuAQHZAQYH0gEHB+4BBwQH0gEH9QEEB8sBBwcDB8sBBwHSAQMH0gEHA9IBB60CAeABAe4BAfUBAQcBBwHnAQHTBAEHAQcB0gEBBwHLAQLLAQcCB9IBAtIBBwQHBwfZAQQOB8sBDgEHAQcCywEOAQcC9QHeAgLuAQcC7gEOA/wBB8ICBAf1AQcHAwf1AQcB/AEDBweYAgIHpgICpgIHAbsCAdcCAwfQAgcCB9ACAdcCAgfXAgAB5QIB8wICB+UCAuwCmAIBBwHlAgIH/QQEBwfvBAcCB9cCAtcCBwMHBwcEBwcHwgIBDgMHDrQCBAcHtAIHAQcDB7QCBwO0AgcOAt4CmAICBwcCB+8EAfYEBAfCAgcHAgfJAgQHwgIHrQIByQICB9ACAQcBBwEHAQcAAge7AgGtAgMHpgIHAa0CAgcHAg6fAgEHAAEHAaYCAaYCAaYCBAcHmAIHAgefAgKfAgcCB58CAAIHnwIAAQcBmAIBmAIBnwIB6AQBmAIBmAIDB5gCBwOYAgcHBA4HgwLQAgEHAwcHBwMHBwcBBwMHB/UBAgf1AQL1AQ4CmAIHAwcHnwIEB58CBwcCB6YCAq0CwgICBwcBpgIAAp8CBwMHmAK7AgGYAgGYAgEHAZECAge7AgABBwG0AgQHB6YCtAICB6YCAALaBAcCB6YCAAGmAgEHAaYCAa0CAdACAdACAskCBwLJAgcDB8ICBwLCAgcDBwcHBAcHB7QCAQcBBwEHAa0CAge7AgO7AgcHAgfCAgHJAgMHDrQCAwfCAgcEB7QCBwcBwgIBwgIEB7sCkQIOArsCnwIC2gQHAQcBBwEHAZ8CBA4HnwIOBAcHnwIOAgcHAgemAgGmAgMHnwIVAq0CBwQHtAIHgQMDB7QCBwG7AgG1BQG0AgIHrQICrQIHAQcBBwEOAQcCB5IFAZECAZgCAZ8CApgCBwMHB4oCAQcBkQIDBweDAgEHAQcB/AEDBweRAgQHkQIH8wIDB4oCBwMHigIHAZgCAZgCBQcHgwIH+gIBBwKKAvoCA5ECBwcEBwefAhUFBwcOigIVAwcOnwIEDgeDAhUCBwcBBwGfAgIH1wIB1wICB+wCAAQH5QIOBwL6AgcCB/oCAAGBAwGBAwL6AgcCB/oCAYEDAgfzAgH6AgGIAwKBA7sCAoEDtAICBwcDBwcHAgcHAgcHAwfeAgcC3gIHAwfzAgcEB+wCDp8CBAfzAp8CBwH6AgH6AgL6AgcBiAMDBwf6AgMHgQMHAYgDAweBAwcBiAMDBw4HAwcHBwMO7AIcAQcE+gIOB5ECAgmPAwIJBwEQAgkqARkCChABCgABCQABCQEJAQkBCQADBwetAgMHtAK0AgIHrQIBrQICB58CAAG0AgHhBAIHpgICpgIHAa0CAqYCBwEHAQcBnwIBrQICtAK0AgIHBwEHAQcBBwGYAgIHnwICnwLCAgSfAgfCAgcCnwLQAgMHmALXAgIHkQICkQIHAweRAgcAAwcHgwIDB4oC0AIBigIDB4MCBwGKAgQHBweYAgQHB5gCBwMHBwcCDpECAQcAAgeYAgACrgIIArQCBwG7AgIHtAIBBwABrQICB60CAq0CBwG0AgIOpgIBDgMHnwIHAAEHAZ8CAa0CAQcCB58CAp8CFQLCAgcCB8ICA8ICBw4CB9ACAZ4GAtAC8QMDB8ICDgLJAgcDB8kCBwPQAgcHAwePAxwFBwcHlgMOAg4HAgekAwIHBwABgQMCDogDAwcHjAgAAQkBBwEHAQsAAuUCBwIH3gIBmggB+gIB+gICiAMHBAekAwcOBLIDBwcHAccDAgfHAwLHAw4BBwEHAbYIAcADBAcHB6sDBAcHB6QDAw4HpAMAAQcDpAMHBwIHwAMCwAMHAwcOuQMDBwfAAwEHA7IDDgcBxwMB+AMDB/gDDgGGBAMHB74EAQcBBwEHAQ4ChAUOAQcBBwEHAQcBBwACDpIFBAcHiwUOAgcOAwcHBwIHBwEHAAOEBQfcAwKgBQcCoAUcAwfDBQ4DB8MFBwIHwwUBBwABvAUBBwEHAgcHAwcHBwIHBwIHBwIHBwIHBwIHBwIH9gQCB/YEAgfoBAMH6AQHA+EEDgcBBwHvBAEHAQcB4QQB/QQCDvYEAw4HBwQHBwfTBAEHAgcHBAfMBAcVA9MEBw4CB/YEAvYEjQQDBwf1CAMHB+EEAQcC4QSNBAHhBAHhBAIH2gQAAwfTBAcCB9MEAQcAAgfFBAG+BAIHxQQCB74EAAIIFwIIFwIIFwLiBBABHgIICwHbBAESAQ4BEAABBwEHAQcBBwEHAQcCBwcCCYYEAgf/AwEHAgcOAQcAAAEHAQcBBwEJAAMO8QMOAgcHAwcOBwIHBwEOAQcABAfcAwnqAwACB44EAAIHjQQAAaIEBQcHlAQHBwYHBweGBA4HBgcHB40EBwcBBwMHlAQHAweNBAcClAQHBAeNBAfsAgABlAQCB5QEApQEBwEHAZsEAaMHAQcCB4YEAoYEBwEHAYYEAwcHBwIHDgUHBwcHlAQCDgcBBwMHBwcDB+MDDgUH3AMHByMD6gMOFQKNBBUCqQQHAakEAgeiBAIHmwQBBwIHlAQBBwACB40EAQsBCwEHAQkB/wMDB+MDBwIJCQEIAQkAAAYHBw7AAyoVBQcHB/8DBwIHBwGNBAMHBxUCDv8DAQ4BBwEHAQcBBwAD6gMHBwMHDuMDAwkHDgESAg4qARACHA4BCQEJAAEHAAEHAgcOAgcHAAEHAQcBBwEHAQcBBwHsAgGIAwGIAwIHBwIHgQMDB/oCgQMC+gIHAgeIAwKIA5YDAQcBBwL6AgcDBwcOBAcHBwcDDg4HBQcHDtcCBwMHB94CAwfeAgcD5QIOIwGdAwEHAQcDDoEDBwEHAwcH8wIEB/MCBw4BiAMBjwMBBwGPAwIHiAMB9AUBsgMEBwfzAkYHBwcHB4EDHAcFBwekAwcHBQcHBw4HAw4VjwMDBwcHAg4HAgcOAwcHBwIHBwEHAQcBgQMEBwcH5QIDBw7eAgIHBwIHjwMCB48DAY8DAQcBBwEHAQcAAewCAQcB5QICgQMHAwfzAg4CiAMHAY8DAY8DBAcHiAMHAQcCjwMHAgcHAwcHBwIHBwMHDg4CBwcDBwflAgMHBwcD5QIOFQEHAgfzAgLeAhUCB/oCBAcHB+UCAg7sAgEHAAEHAuUCBwHlAgLlAgcB7AIEBxUODgIHHAIHFQIVnQMCDg4AAQcAAQcBBwABBwEHAQcBBwEHAQcBBwEHAAGSBQIHuwIDB7QCBwMHtALJAgIH/QQCtALJAgIHBwIHBwIHBwEHAbsCAbsCAgcHAQcBrQICB6YCAqYCBwMHBwcDBwcHAgcOBAcHB4MCAg6DAgIHBwMH/AEOBIoCBw7JAgMHpgIHAqYCBwMHpgIHA60CwgIHAq0CBwGtAgGtAgIHDgIH3gIBDgEOAhYIAg4OAwcIFgMIBw8DBwcHAQ4BDgEOAAABtAIBBwHJAgMHwgIHAQcBBwIHuwICB7QCA7QCBwcByQIB0AIB7wQEB8ICB58CAg67AgMHBwcDBwcHAQcDBwcHAgcHAgcHAweYAgcDmAIHHAQHtAIHBwO0AgcHAge7AgHCAgIHyQIB1wIB0AIDCA7zAgIHBwIHFQIH7AICHNACAgcXAQkBBwAAAgfQAgEHAQcBBwEHAAO7AgcHAckCAYsFAcICAQcBBwG0AgEHAgemAgEHAaYCAaYCAweYAgcCnwLCAgKfAgcCpgIHAwcHmAIDBwcHAwcHigIBBwGRAgKYAioCB7QCBAcHpgIHAgetAgG0AgIHBwEHArQCBwG0AgMHrQIHAAQHB8ICDgQHBwfCAgIOwgICBw4CDgcCBw4CBwcBBwAEDgeYAgcCDp8CAAACB6YCAQcBBwAAAcICAcICA7sCB8kCAcICA7sCB8kCAgfCAgPCAgcHAwfCAgcB0AIDBwcHBAcHB60CAQcCBw4EBwcHmAIEBweYAg4CBwcDB58CDgOfAg4jAgfQAgHQAgHXAgHXAgLXAgcB3gID5QIODgQHB+wCDgMHBwcEBwfeAg4EBwcHBwEOAgcHAQcABAcHrAYOAQcAAtACBwIH0AIAAwfsAg4CB/MCAgcHAwcHBwEHAgfXAgABhQgB0AICyQIHAAIHwgIDwgIHBwHlAgIH3gIB3gIDBwfQAgMHBwcC1wIVAwcHBwMHBwcBBwMHBwcFBwcOrQIOAgcHBgcHrQIOFRwCB9ACBAe0AhUHAQcBBwABBwHVAwMHzgMOAQ4CB84DAAQHB+MDDgMHBwcEBwfVAw4CBwcBBwACBwcBlAQBlAQCB40EAAUHBwe3BA4CDsUEAwcHBwQHBw6pBAIHBwIHBwEHAAHtBQPmBQcHAQcCBwcCBwcCBwcDBwfKBQIHygUBygUCwwUHAQcCFQ4C2AVGBQcHBwftBQMHBwcFDhzDBQ4OAgcOAg4HBBXRBQ4VAQcEBw4HBwYOB8oFBw4VAwcOBwUHBwcHBwUODge8BRUCBwcEBwcHBwIOBwIHDgMHDgcDDgcOARUCBw4BFQACBwcCBw4DBwcHBAcH7QUcBAcHBw4FBwffBRwcAwcVlwYHBwcH5gUcFQcCBw4FBwf7BRUcBAeQBhUVAboGBgcHDt0GBwcDBwcHAw7rBgcDBwcHAgcHAgcHAQcABQcH1gYHBwIH5AYEB9YGBw4B+QYCvw4OAgmOBwELAQsBBwABhwcCnAcqBAeFCA4HBAcHhQgHAweMCAcCB4wIAwcH/gcDBw7wBwIHBwQHBwcHAQ4CBwcBBwHbBwIH2wcAAgnbBwABBwIH6QcC6QcHAQcBDgIHCgACB80HAs0HBwEHAQgBBwEHAQoCsQcHAgcHAQcCowcHAQcCB6MHBJwHBwcHAQcBBwQHjgcHBwMHlQcHBAeOBwcHA5UHBwcBBwG/BwG/BwPNBwcOAw4HDgIODgIHHAAEBwfGBxUBBwMVsQcVAg6xBwIOBwHGBwMHBwcDBwcHAwcOBwMHBwcFBwcH1AcOBAcOBwcGBwcHB78HHAgHBwe/BwcHDgcDBw4HBQcHBwe4BwYOB7gHBwcVAwcOBwQHBwcHBQ4HsQcVDgMHDgcEBwcHBwUOB7EHDgcEBw4HBwUHBwcHxgcFDgeqBwcVAwcVDgUHBwcHBwYOBweVBxUOBAcVBwcDFQcOBgcVB44HDhUEDgcHDgMHFQcEDgcHBwYHFYcHFRUHBA4HDqMHAwcOBwQHBwcHBQ4HnAccFQMHDgcEBwcHBwYOB4cHHBUOAwcOBwUHBwcHDgcOBweHBxUOFQIHDgMHBwcHBweVBw4VHA4EBwcHBwUHB6oHDg4FBwcHB7EHBQ4HsQcHFQIHFQIHBwO4BxUVAgcHAgcHAQcCBwcCB78HBAe4Bw4OAgcHAwcHvwcDBwe/BwIHBwIHBwIHBwIHsQcCB6oHAgejBwEHAaMHAqMHDgIHqwcBBwADB+IHBwUHBw7GBwcDBwfUBwYHBwcHDrEHAgcHAwcHBwIHBwMHBwcDDrEHBwIHBwIHsQcCB6oHAgejBwIHnAcDB5UHBwIHlQcCB44HAgeHBwIHgAcCBwcCBwcEBwcH3QYBBwAAAgfdBgACB9YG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Bw4OBwQHBwcVBgcH2gQVBwcCBwcBBwEOBQcH2gQHBwMHB+EEAgfhBAEHAQcDBwfhBAESBBIHzASGBAEqAg4VAAERAgcOAAEOAgcHAgcHAgcHAwcHmggCBwcCB5MIAgeMCAL/A40EBOgEBwcHA4QFBwcDB4sFBwAFB5IFB7MGBwIH0wsAAQcBiwUDB4QFBwGLBQMHiwUHAAIHkAYDB4kGBwMHiQYHAwcHggYCDvsFAwcHBwEHAgcHAQcBIwMHFcoFAgcOAQcEDge8BesGAQcBBwG8BQEHAQcBBwMOBwcDBwcHAwcODgQHBwcHAg4HAQcDBwcOAwcOHAQOBw7aBAEqAgcOAxXTBAcCFQcCDgcEFQ6wBAcEBwcHBwMOBwcEDg4HogQCBwcBDgEVAyr/Aw4BBwQOBwcHBAcHB5QEAwcOBwMHBwcEBwf4AwcDBwcHBAcH8QMVCAcHBxXOAwcOBwIHBwQHBwcHBQcHBwfjAwEHAQcDB+MDHAMH3AMHBP8DBwfkBgQHB/8DDgIHBwMH+AMOAgcHAgcHAwcHDgQHBwcHAgcHBAcHDscDAgcHAgfcAwMH1QMHAwfVAwcEB9wDDgcFhgQHBwcVAbAEAweEBQ4FBwegBQ4OBQ6ZBQ4OBwQHB7UFBwEOAQcCB4IGAgeeBgAEB5AGDgcGBweQBgcHBwUHlwYHBwcEngYHBwcB+QYDB44HBwGVBwIHjgcBlQcBjgcBlQcDB44HHAYHBweVBw4OBQcHowcOBwQHB6oHBwQHBweOBwMHqgcHAwcHowcEBwcHlQcCBwcCBw4CBwcDBwcHAgcHAwcHBwEHAQcBBwIOBwIHBwIH1gYAA90GBwcBBwEHAQcB1gYEDgfPBg4CBw4CBwcCB9YGBQcHBwfBBgIHFQIHDgIHBwMHwQYHAwfkBgcC5AYOBAcHB9YGBQcH1gYHBwQHBwfPBgQOzwYHBwEHA9YGBwcBBwABBwEHAAIHDgIHBwIHBwMHBxUBBwEHAQcBDgABBwIOMQEOAQ4BDgEOAQ4BFQEHAQ4CDhwAAQcBBwEOAw4V/QQDBwccAgcOAgcHAgcHBQcHB+gElgMCBwcEBwcHFQMHB+gEAwcH2gQEB9oEDoEDAQcBBwIHHAEHAQcCBwcDBwcHAwcHHAABBwIHFQMHBw4DBw6GBAUHBwcO8QMEBwcHDgIH/wMBBwIHBwQHBwf4AwMHBwcDB+MDDgQHB9UDDgIHBwQHB/gDBwIHBwQHB+oDBwMHB/EDBAcH8QOBAwMHB+oDAwfqAwcCB+oDAQcBBwEHAQcBCQABxwMEBwfHAwcDBwfHAwIHBwIHBwEHAAG5AwO5AwfHAwEHAccDAcADBAcH1QMOBAcHB9UDAg7VAwMHBwcCBwcDBweyAwEHAQcBBwABuQMDB7IDBwIHsgMDB6sDBwACsgPOAwMHBwcCDqsDAgcHAQcAAwcHhwcCBw4CCwcBFQEHAYgDAAMHB4gDAweIAwcEB4EDBwcCB4EDAQcCB5YDAgePAwKPAwcB8gYCjwMHAweBAw4DiAPcAw4AAgcHAQcBBwUHBwcH5QIBBwMH3gIHAt4CBwEHAgf6AgIHgQMDB/oCBwKBAwcBiAMEBwekAwcDBwekAwEHAALAAwcExwMHlgMHBAcHsgMHAge5AwEHAAQHB84DDgMHBwcEBwfAAw4DBwcHAQ4DBwekAwEHAAIHuQMAAscDBwIHwAMDxwMHgQMDwAMHBwIHBwLcAw4ABRUH1QMHDgEHAgfcAwMH1QMHA9wDBwcCB/8DBgcHDtwDB+wCAQcCB+oDAQcC4wPsAgAB3AMB4wMEB9UDBw4E1QMHBw4CBw4CBwcDBwfqAwIHBwIHDgMHBwcDBwfAAwEHAsADBwEHAgfqAwHqAwGXBgEHAQcBBwIHBwIHBwIHBwEHAAQHB6QDBwQHB50DBwIHBwMHnQMHAgedAwGdAwIHnQMBnQMDBwerAwIHBwIHpAMCBwcCBw4DBweIAwIHBwEHAAUH+gIHB8kCAYgDAgeIAwEHAAGBAwMH+gIHAgf6AgGBAwQHDgcHAwcODgMc1wIVAwcHBwIHBwEHAuwCBwQH7AIHBwIH8wIEBwcO1wIFBwcHB9ACAgcHBAcH0AIHAwcH0AIDB9ACDgUHyQIODrsCA+wCtAIVAAABBwMHB8kCAgcOAwfCAgcDB7sCDgLCAg4CBwcBBwEHAgcVAQcBBwEHAgemAgABBwGfAgMHrQIHAbQCAbQCAwetAgcBtAIEBwfJAg4DBwcHAwfCAg4BBwGtAgQHwgIHBwUHB7sCB7sCAgfCAgIH9gQBwgIB9gQDB7QCBwG7AgG7AgIHDgMHBwcCDrQCAQcDtAIHyQIBhAUCB/0EAwcHnwIBDgUOB4oCBw4BBwIHkQIDkQIHBwLJAgcCB5kFAQcCB8ICAwfCAskCAge0AgK7AgcBwgIBBwHCAgEHAf0EAwe7AgcBwgIBiwUFBwetAgfXAgEHAYsFBAcHwgIOAgfQAgMHDpECAgcHAgcHAQcABAcHpgIOBAe0AgfXAgK0AgcCtAIHAwe0AuUCAbQCArQCBwQHBw6mAgMHBwcDDqYCFQEHAAUHBw67AuUCAwcHDgQHBwcHAgcHAwcHrQIBtAIEDgeYAg4CBwcCB9ACA6YCByoFBwe7AgcHAQcCyQLeAgMHyQLlAgEHAckCAQcByQIBBwEHAAMHwgIHAckCAwfQAt4CAskCDgUHDuUCDtcCAgcHBAcHBwcBDgIHBwEHAAQH1wIHBwQH1wIHBwAC3gIHAd4CAt4CBwIH3gIC3gLQAgUOBw7QAg4BBwIHBwQHB94CBwQHB9cCyQIE3gIHB8ICAwfeAgcB5QIB5QICBwcEBwcHyQIBBwMHBwcDBwe7AgQHBwetAgQHtAIHBwQHB60CBwQHtAIOFQQHrQIO1wID1wIHtAICB9cCAtcCBwMH3gIHAeUCAuUCBwEHAaAFAgfeAgEHAAHXAgLlAgcBBwADBwf6AgQHBwcOAg7sAgMHBwcBDgIHBwEHAAQH0AIHnwIEB9ACB5gCAgfJAgLQAgcB0AIDB8kCmAIByQIByQIDBw4HAwcHBwQOuwIOBwIHBwMHB8ICAQcDB7QCBwMHtAIOAAHCAgIHuwICBwcDBwcHBAcHnwIHAgcHAwefAhUDB5gCFQLCApECBAe7AooCBwG7AgIHwgIDB7sCBwEHAvYEBwEHAbQCAq0CBwIHuwIAAbsCAg67AgEOAAAEBwcOrQIDBwcHAg6tAgMHBwcBBwEHAZ8CA58CB5YDAweYAp0DArUFBwG1BQKRAgcDB5ECnQMBkQIDDgefAgQHBwcHAgcOAw6fAgcCB6YCAgemAgKfAsADAd8FBAcHDooCAgcOBAcHBwcFBwcH9QEOAQcBBwL1AQ4CkQIHAZgCBAe0AgcHAAIHugYBuwIByQICB7sCAsICBwHQAgHXAgHIBgIHyQIBBwACCJ0DAgcHAQcAAo8DzgMClgMHAwedA8cDAZ0DAp0DBwQHB7kDFQMHBwcEBwerAxUCBw4BDgEHAQcEDqQDDqQDAgekAwOrAwcHBAcHBwcFBwcHqwMVAQcBBwKrAyoCB9UDA84DBwcBBwEHAgcHAwcHDgEOBA4HqwMHAQcCB8cDBKsDBxUOAv8DBwIH+AMB/wMBBwIH1gYBBwAB6gMCB+MDAAH/AwEHAQcBDgLqAwcCBwcDBwcHAgfxAwMHDtwDBAcHzgMOAgfcAwEHAQgBCAEMAAPHAwe0AgIHwAMBxwMCwAMHAcADAsADBwIHwAMDwAPCAgcGBwcOuQMHBwMHBwcCDscDAwcHBwMHBwcDBwcHAgcHAgeyAwADBwerAwQHpAMOyQIDB6QDBwABBwGkAwIHIwMHDg4DBwcHBQcHgQMVtAIDBwcHBQcH8wIHDgMHiAMHA4gDDgcEBweIAwcBBwOIAwe0AgGPAwEJAQkBiAMEBwcH+gIDBweBAwIHBwP6AgcHAQcBBwMH8wKfAgEHAAHsAgLlAgcBBwAB5QIABAcH0AKYAgIH6AQAAgfQAgADBwcHAQcBBwEHAgetAgACB7QCAAG0AgK7AgcBuwIDB7QC/AEBtAICtAIOBAcHDt4CBAcHB94CAg7eAgIHBwEHAAG+BAMHB8ICAwfJAu4BA8kC5wEVAskC/AECBw4CBwcBuwIAAge+BAMHtwQHBAewBAcHA7QCB4MCAQkDBwemAgEHAqYCBwMHBwcEBweRAgcEB5ECBwcDmAIHigIAAakEAZECAakEApECBwEHAAGKAgIHgwIBBwAB/AECB/UBAfwBAfUBAvUBBwEHAvUB9QECB+cBBQcH5wEODgQHB/wBDgMHBwcEBwfuAQ4EBwcHBwEOAgcHAQcAAgfnAQH1AQL8Ae4BAwcO9QEDBwfnAQMH5wEHAecBAweDAgcDgwIH7gECB4MCAwf8AQcEB/wBBwcDgwIHBwEHAZECAZgCAZECAAACB/wBAAH/AwMH7gEHAfUBAfwBBQcH7gEODgQHBwf1AQQHB+4BDgMHBwcDBwfuAQIHBwEHAAHuAQIH5wECB+cBA+ABDgcB7gEB7gEBDgMHB9kBAwfZAQ4C2QEVAgfuAQLuAQcAAu4BBwIH7gECB+cBBQcH2QEHigICB+ABA+ABB4MCAfwBAfwBAYMCAYMCAYMCAweKAq0CAYoCAweDAgcBigICBwcDBweRAgIHBwMHigKtAgACB7AEAAMHDu4BAwcH9QED9QEOBwLuARUDgwIHBwIHDgMHBwcFBwf1ARWKAgEHAvUBFQIHigICigIHAgeKAgKKAgcBogQDB4MCDgMH/AEHBQf8AQcHigIDB4MCBwGKAgGfAgEHAZgCAZ8CAaYCAaYCAwcHpgIDB8UEBwKtAp8CAwcHpgICBwcCB6YCAQcBnwIDDpECFQEHAaYCAwcOqQQDBwewBAOtAoMCDgKmAoMCAgefAgMHmAIHApgCBwMHDgcDBwcHAwcHgwIBBwKDAg4DB5gC/AEBmAICB5ECApECgwIDB4oCBwMHigIHAweDAgcDB4MCBwIHgwIBBwEHAfwBAAEHAeoDAecBAgfuAQABpgICB58CAQcAAZ8CAweYAucBAZgCAYYEAZECAgcHAoMCFQGRAgEHAQcBgwIEgwIH7gEVAweGBA4ChgQOBAcHDvUBAwcHBwEOAgfnAQAC/AEHAoMCpgIBgwIDB/UBBwIH9QEC9QEOAAEHAfwBAw7uAQcBBwH1AQEHAQcBBwEHAQcCB9IBAgfZAQHZAQHgAQLgAQcB4AEC7gH8AQIHDgIHBwIH7gEB5wEB9QECB+4BAgfuAQPnAQ4HAQ4EBweDAg4CB4oCA4MCDg4CB6YCAqYCywECpgIHAa0CAa0CBAefAgcHAa0CAbQCAZQEAgeNBAABBwEHAQcAAw78AQcAAoMCBwGDAgQH/AEHigIC/AEHAvwBBwEHAfwBAQ4BBwAAAwcO5wEDBwfuAQPnAQcOAucBDgMHB+cBBQcH4AEHigIBBwHnAQIHBwYHBw7EAQeKAgMHBw4DBwcHAQ4CB70BAAACB8sBAssBBwHSAQLSAcICBAfEAQcHAwfEAQcCywEHAeABBAeDAgcHAweDAgcCB4MCAYoCAweDAgcCB5ECApECBwGYAgIHkQICB5ECAweRAgcDDvwBDgMHB/wBAfwBA4MCB5gCAYoCAooCBwEHAQcBgwICB7sCArsCFQIHyQICyQLuAQHJAgACB6kEAcICAge0AgEHAbQCAcICAcICAcICAge7AgEHAge0AgEHAgetAgMHpgIHAgemAgGbBAQHnwIHBwGmAgMHpgIHAa0CAa0CAAADB5gC7gEDB5gC5wEBmAICmAKDAgKYAoMCAweKAgcCigIHAweKAgcBBwEHAgf8AQMHB+4BAwcHBwQHB9kBBwIHBwQH2QEOBwLnAQ4CB/UBBAcH5wHnAQIHzgMB7gEC7gHuAQEHAecBAucBBwEHAQcAAcADAdkBAALZAQcB2QEEB9kBBw4B7gEEB+4BBwcDB+4BBwH1AQH1AQH1AQHuAQGyAwPuAQcHAfwBAwf8AQcCgwIHAwcH/AEEBwcHDgQODuABywECBw4CBwcBBwAB4AEC4AEHAecBAe4BAe4BAQcC4AHEAQHnAQIH4AEAAeABAwfSAQcDB9IBBwMHB8sBAgfSAQAB0gEDB8sB4AEDB8QB4AEBxAECB70BAcQBAcsBAwcHxAEEB70BBwcDB70BBwIHxAEBywECB8QBBAe9AQfLAQPEAcsBBwLEAQcCB8QBAcsBAgeIAwEHAb0BAb0BAb0BAAHSAQHSAQMHywEHAtIBDgLZAQ4B4AEB4AEBxwMC4AHnAQHgAQIH2QEB4AEFBwfSAQfgAQMH0gEHAtIBBwIHsgMAAssBBwPLAQfuAQEHAcsBAAHEAQHLAQHgAQIHBwEVAQcB5wEC4AEHAecBAecBAe4BAwcH4AEEB+ABB9kBAQ4CB+ABAAHgAQHgAQHuAQHAAwHnAQLnAQcEB+ABywEHAbIDAwfnAcQBAgfgAQPgAQcHAe4BAu4BBwH8AQEHAQcBBwABBwEOBAcHywHEAQEHAcsBAwfEAQcBywEB2QEB2QECB9IBAAMHywEHAdIBAgfLAQGIAwHLAQHLAQMHxAEHAcsBAAGPAwHLAQEHAY8DAwe9AQ4CB8sBAdIBAdIBAgfLAQEHAcsBAcsBAsQBrwECxAEHAgfEAQEHAwe2AQcBvQEBvQEAAAMHrwEHAwevAQcCtgEHAcQBAcQBAcQBAcQBAge9AQACB70BAcQBAgcHAgfCAgABwgIBrwEBrwEDB6gBkwEBqAEBqAECB6gBAagBAQcBqAEBtAIDB6gBBwEHAgehAQGoAQGhAQEHAAGTAQABnwIBhQEBhQEBhQEBhQEBhQEBkwEBkwEBkwEBkwEBkwEBBwGMAQEHAYUBAgeMAQABkwEBkwEBkQIBmAIBkwEBkwEBkwEAAYwBAYwBAAGDAgF+AX4BfgGFAQGFAQEHAX4BhQECB34AAQcBdwF+AYUBAAF+AX4BfgKFAQcAAQcBfgGFAQABBwF+AYUBAYUBAYUBAYUBAYUBAYUBAAF+AYwBAYwBAYwBAgeMAQKMAQcBBwGMAQEHAAEHAXcAAAFpAWkBdwABCQEJAWIAAWIBBwACB4UBAZMBAAFUAAFbAQcBBwABCQABBwEJAQkBJQEHAQcBKgGoAQACBwcAAZMBAQcBBwEHAQcBBwEHAQcBBwEHAQcBBwEHAQcBBwEHAQcBBwEHAQcAAgeTAQIHjAEBBwEHAQcCB3cBBwEHAQcBBwEHAQcBBwEHAQcBBwEHAQcBBwEHAQcAAQcBBwEHAQcBBwEHAQcBBwEHAKYKAAAAAAAAAPD/P/////8BAC8AAAAAAAAAAAD+/////z8AAQAAAAAAAAAAAP5/////BwABAAAAAAAA8P////////9/AAEAAAAAAMD///////////8DAQAAAAAAAAD+////////HwABAAAAAAAAwP//////////AwF/AAAAAMD///////////8HBP8DAAAAAP///////////wcOAAAAAAAAAID///9//v8BAAIAAAAAAAAAAOD//5///wAAUgAAAAAA+AEAAP7//////wADDwAAAAD7////PwD+////BwN/AAAAAOr///8/AOD///8HEwD/AAAAAADw//////z/AwAFAOB/AAAAAID+//////8BAAMAACAAAAAAAPv//////wAAAQAAwAcAAAAM+P//////AAACAAAAAAAAAAD8//////8AAAEAAAAAAAAAAPD/////fwAACv//BwAAAAAAAADw//8DAAROAAAAAPD//////wH+PwAAAAYAAADw//////////9/uAEAKgAAAAAAAAAegP////9/AAAN////AAAAAAAAAP//PwCAB38AAAAAgP///////wcAAAAAAgAAAAD4/////+f/fwAAAAABAAAAgMf/////7/8nAAAAAAEAAADg///////n//89AAAAAQAAAPz//////8///B8AAAABAAAA4P//////9///bywAAAIAAGD+//////+fP/8PAwAAAQAAAPf//////+//5z8+AAAaAAAA+P+Bg///A/7H/QMAAAP/fwAAAADD/x/40+HyAwAHG/////8DAAAAAAAAAADg/wclAAAA/H3+////n58/AAAAAAEAAAC+//P///9/5A8AAAAAAQAAAPn/7///////AQAAAAABAADg/8P/////P+7/DwAAAAEAAPB//vn///////8AAAAAAQAA+Pf/5///////HwAAAAABAADP////////////CxAAAAEAcP//Of7///////8HDgAAAQDw/9//9///////f4EHAAATf/D///8/APD/H/gDAAD+BwT/AP7///8B8B8AAPAPjP8HAv//gP//PwAAAPB98A8Y/gcaAOD/////DzAAHPD///9/AAT//////w8AAAAAwB+A//8HAf////9/AAAAAAAAAAD4/wcC/////wcAAAAAAAAAAPz/BwH/////PwAAAAAAAAAA//8HAf///38AAAAAAAAAAADw/wctAACA/////////x8AAAAAAAIAAPj//////////wEAAAAAAQAA////n/////9/AAAAAAABAPDz//////////8fAAAAAAEA/P///////////wcAAAAAMP8A4P///3/DHwAAwP///wcD/////////wEAAADw////BwL/////////AAAAAP7///8HAf///////wMAAAAAAP///wcB////////AwAAAID/////BwX//////w8AAAAAAPj4//8HaACA////+f////8BAAAAAAADAPz///83/////wcAAAAAAAHg/////z//////fwAAAAAAAgD//////w///yMAAAAAAAAC8P///////////wMAAAAAAAP4///////+//9/AAAAAAAAGv8PAOD///8P/AcAGOb//wcC/////////zcAAAAAwP//BwH/BwD/////Bz8AAAD///8HAf////////8PAAAAAPj//wcB/////////wcAAAAA/P//BwH/////////AQAAAADA//8HAf///////w8AAAAAAPD//wcB////////AwAAAAAAAP//BwL//////38AAAAAAAAA//8HAf//////PwAAAAAAAOD//wc4gP//////////BwAAAAAAABH//////////wcAAAAA4P8HAf///////5D/AAAAAAAA8AcC//////////8CAAAAAPD/BwH//////////wAAAABA/v8HAf//HwD///8/AAAAAAAA/wcC/////////08AAAAAAPz/BwL/////////HwAAAAAA//8HAf////n///8AAAAAAADg/wcC////f/7/HwAAAAAAAPj/BwH////n//8DAAAAAAAAAP8HAf///z//fwAAAAAAAAAA/gcB////////AQAAAAAAAPD/BwH//////x8AAAAAAAAA8P8HAf//////DwAAAAAAAAAA/wc=";
  }
});

// server/server.mjs
import http from "node:http";
import { createHash, randomBytes } from "node:crypto";
import { createReadStream, readFileSync, realpathSync, statSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { dirname, extname, join, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { pipeline } from "node:stream";
import { brotliCompress, constants as Z, gzip } from "node:zlib";
import { promisify } from "node:util";

// node_modules/ws/wrapper.mjs
var import_stream = __toESM(require_stream(), 1);
var import_extension = __toESM(require_extension(), 1);
var import_permessage_deflate = __toESM(require_permessage_deflate(), 1);
var import_receiver = __toESM(require_receiver(), 1);
var import_sender = __toESM(require_sender(), 1);
var import_subprotocol = __toESM(require_subprotocol(), 1);
var import_websocket = __toESM(require_websocket(), 1);
var import_websocket_server = __toESM(require_websocket_server(), 1);

// src/sites/ville/trame.js
var RUES = [
  { id: "av-halles", axe: "z", c: -214, a: -212, b: 224, l: 16, ch: 9, sol: "asphalt" },
  { id: "rue-ouest", axe: "z", c: -112, a: -212, b: 224, l: 12, ch: 6.4, sol: "asphalt" },
  { id: "rue-horloge", axe: "z", c: 0, a: -212, b: -40, l: 12, ch: 6, sol: "pave" },
  { id: "av-lac", axe: "z", c: 0, a: 110, b: 236, l: 18, ch: 9, sol: "asphalt" },
  { id: "rue-est", axe: "z", c: 112, a: -212, b: 224, l: 14, ch: 7.4, sol: "asphalt" },
  { id: "av-depot", axe: "z", c: 214, a: -212, b: 224, l: 16, ch: 9, sol: "asphalt" },
  { id: "quai", axe: "x", c: 214, a: -288, b: 292, l: 20, ch: 10, sol: "asphalt" },
  { id: "boulevard", axe: "x", c: 122, a: -288, b: 292, l: 24, ch: 15, sol: "asphalt" },
  { id: "rue-republique", axe: "x", c: 0, a: -222, b: 222, l: 14, ch: 7.4, sol: "pave" },
  { id: "rue-haute", axe: "x", c: -112, a: -222, b: 222, l: 12, ch: 6.4, sol: "asphalt" },
  { id: "cimes", axe: "x", c: -205, a: -288, b: 292, l: 14, ch: 8.4, sol: "asphalt" },
  // ruelles piétonnes
  { id: "tanneurs", axe: "x", c: 39, a: -106, b: -38, l: 6, ch: 0, sol: "pave" },
  { id: "orfevres", axe: "x", c: 39, a: 38, b: 105, l: 6, ch: 0, sol: "pave" },
  { id: "chats", axe: "x", c: -39, a: -106, b: -38, l: 6, ch: 0, sol: "pave" },
  { id: "lavoir", axe: "x", c: -39, a: 38, b: 105, l: 6, ch: 0, sol: "pave" },
  { id: "escalier-ouest", axe: "z", c: -43, a: -106, b: -40, l: 6, ch: 0, sol: "pave", pas: 1 },
  { id: "escalier-est", axe: "z", c: 43, a: -106, b: -40, l: 6, ch: 0, sol: "pave", pas: 1 },
  { id: "ruelle-poste", axe: "z", c: -43, a: 40, b: 110, l: 6, ch: 0, sol: "pave" },
  { id: "ruelle-verre", axe: "z", c: 43, a: 40, b: 110, l: 6, ch: 0, sol: "pave" }
];
var PATES = (() => {
  const V = [...RUES.map((r) => r.axe === "z" ? [r.c - r.l / 2, r.c + r.l / 2, r.a, r.b] : [r.a, r.b, r.c - r.l / 2, r.c + r.l / 2]), [-38, 38, -38, 38], [-9, 9, 30, 112]], Z2 = [.../* @__PURE__ */ new Set([-292, 204, ...V.flatMap((v) => [v[2], v[3]])])].filter((z) => z <= 204).sort((a, b) => a - b);
  let d = "";
  for (let i = 0; i + 1 < Z2.length; i++) {
    let x = -288;
    for (const v of [...V.filter((v2) => v2[2] <= Z2[i] && v2[3] >= Z2[i + 1]), [292, 292]].sort((a, b) => a[0] - b[0])) {
      if (v[0] > x) d += `M${x} ${Z2[i]}H${v[0]}V${Z2[i + 1]}H${x}Z`;
      x = Math.max(x, v[1]);
    }
  }
  return d;
})();

// src/sites/ville/plan.js
var VILLE = {
  site: { id: "ville", name: "Ville basse", size: 640, waterY: 0, killY: -16, coeur: { r: 40 }, lac: { x: 0, z: 640, rx: 2e3, rz: 402 }, pates: PATES },
  eras: {
    averse: { site: "ville", name: "J\u22121096, 22 h 15", label: "L\u2019averse", time: "night", weather: "storm", decay: 0.35 },
    soir: { site: "ville", name: "J\u22121461, 19 h 40", label: "Heure dor\xE9e", time: "dusk", weather: "clear", decay: 0.1 }
  },
  /** Points d'insertion (pieds du joueur). Les identifiants sont figés : la carrière s'en sert. Les positions suivent le bâti. */
  spawns: {
    embarcadere: { name: "Embarcad\xE8re", pos: [0, 2.03, 252], yaw: 0 },
    toits: { name: "Toits du quartier haut", pos: [-151, 30.69, -96], yaw: -2.11 },
    metro: { name: "Station de m\xE9tro", pos: [-133, -6.93, 119], yaw: -1.57 },
    chantier: { name: "Chantier de la grue", pos: [135, 15.16, -126], yaw: 2.36 },
    depot: { name: "D\xE9p\xF4t des trams", pos: [156, 8.17, 58], yaw: 1.3 },
    clocher: { name: "Clocher", pos: [-59.6, 47.65, -190.9], yaw: -1.57 },
    rocade: { name: "Voie rapide", pos: [249, 17.72, -25], yaw: 1.68 },
    halles: { name: "Halles", pos: [-190, 8.17, 44], yaw: -1.57 }
  },
  /** Ronde de la cible par époque (boucle fermée, à moins de 40 m de l'origine). */
  routes: {
    averse: [{ p: [0, 8.14, 12.4], wait: 3 }, { p: [9, 8.14, 9], wait: 1.5 }, { p: [13, 8.14, 0], wait: 3 }, { p: [9, 8.14, -9], wait: 1 }, { p: [0, 8.14, -13], wait: 3 }, { p: [-9, 8.14, -9], wait: 1.5 }, { p: [-13.4, 8.14, 0], wait: 2.5 }, { p: [-9, 8.14, 9], wait: 1 }],
    soir: [{ p: [-10, 8.14, -20.6], wait: 5 }, { p: [-14.3, 8.14, -13], wait: 1 }, { p: [-14.2, 8.14, 3], wait: 2 }, { p: [-11, 8.14, 14.2], wait: 0 }, { p: [-3, 8.14, 14.3], wait: 3 }, { p: [7, 8.14, 14.2], wait: 1.5 }, { p: [12.8, 8.14, 13.2], wait: 0 }, { p: [14.2, 8.14, 4], wait: 2 }, { p: [7, 8.14, -14], wait: 3 }]
  },
  /** Meilleur trajet connu (s). */
  par: { embarcadere: 26.3, toits: 21.7, metro: 22.8, chantier: 21.8, depot: 17.9, clocher: 23.1, rocade: 26.7, halles: 20.6 },
  /** Véhicules garés (données pures ; voir docs/CONTRATS.md). */
  vehicules: [
    { id: "ville-1", type: "berline", pos: [13, 2, 217.4], yaw: 1.57 },
    { id: "ville-2", type: "moto", pos: [250.4, 17.41, -17], yaw: 3.14 },
    { id: "ville-3", type: "4x4", pos: [141, 8.14, 25], yaw: 0 },
    { id: "ville-4", type: "camion", pos: [-181, 8.16, 46.4], yaw: -1.57 },
    { id: "ville-5", type: "moto", pos: [-92, 5.6, 117], yaw: -1.57 },
    { id: "ville-6", type: "moto", pos: [-52, 24.13, -201.9], yaw: -1.57 },
    { id: "ville-7", type: "4x4", pos: [128.6, 13.58, -114], yaw: 1.57 },
    { id: "ville-8", type: "berline", pos: [-141, 13.21, -110.4], yaw: -1.57 }
  ]
};

// src/sites/desert/plan.js
var DESERT = {
  site: {
    id: "desert",
    name: "Site 12",
    size: 800,
    grille: 480,
    waterY: -60,
    killY: -40,
    coeur: { r: 40 },
    courbes: 6,
    rues: "M40 -174L83 -163L125 -159L169 -160L214 -157L253 -140L281 -106L295 -64L302 -20L302 24L297 68L291 112L291 155L283 198L263 238L230 268L192 291L151 306L108 312L65 306L25 287L-14 268L-56 255L-100 256L-144 262L-188 268L-232 258L-269 236L-293 200L-300 156L-298 113L-293 69L-288 24L-288 -19L-290 -64L-293 -109L-288 -153L-269 -193L-232 -212L-186 -216L-143 -207L-100 -195L-58 -184L-14 -177L31 -175ZM70 311L58 281L49 246L44 212L41 178L39 145L34 112L23 80L11 46L10 44M122 -36L113 -34L100 -31L88 -27L77 -21L67 -16L55 -11L44 -7L42 -6M0 -128L13 -127L31 -125L48 -122L64 -118L79 -113L94 -107L112 -101L126 -97L128 -96M240 132L219 115L192 96L163 86L135 76L107 64L79 51L52 37L36 26M-160 -112L-145 -102L-127 -89L-111 -77L-94 -65L-79 -51L-65 -38L-47 -24L-40 -18M120 -162L143 -168L171 -173L195 -182L209 -203L212 -229L202 -253L182 -265L161 -249L160 -248M0 -112L0 -106L0 -98L0 -89L0 -80L0 -72L0 -62L0 -53L0 -46L0 -44M-68 58L-65 55L-60 51L-56 46L-51 41L-47 36L-42 31L-39 27L-38 26M0 -350L0 -112"
  },
  eras: {
    sables: { site: "desert", name: "J\u22125110, 13 h 30", label: "Plein d\xE9sert", time: "noon", weather: "sec", decay: 0.3 },
    tempete: { site: "desert", name: "J\u22125111, 18 h 50", label: "Temp\xEAte de sable", time: "dusk", weather: "sable", decay: 0.22 }
  },
  /** Scène de fin (époque tempete) : cour ronde au sud de la tour prototype, murs courbes à l'ouest et au sud (abri du vent), fente dans l'axe du soleil couchant. pos : centre, au sol ; yaw : regard vers la tour (nord) ; r : rayon dégagé. */
  fin: { pos: [0, 0.05, 27], yaw: 0, r: 14 },
  /** Points d'insertion (pieds du joueur). Les identifiants sont figés : la carrière s'en sert. Les positions suivent le bâti. */
  spawns: {
    piste: { name: "Bout de piste", pos: [0, 0.1, -329], yaw: 3.14 },
    cimetiere: { name: "Cimeti\xE8re d\u2019avions", pos: [-245, 1.6, -130], yaw: -2.05 },
    canyon: { name: "Fond du canyon", pos: [-186, -15.95, 190], yaw: -1.35 },
    relais: { name: "Station-service", pos: [255, 2.1, 132], yaw: 1.08 },
    radar: { name: "Butte du radar", pos: [152, 24.1, -221], yaw: 2.55 },
    hangars: { name: "Hangars", pos: [226, 0.1, -62], yaw: 1.57 },
    forage: { name: "Forage", pos: [-52, 3.1, 288], yaw: -0.2 },
    convoi: { name: "Convoi en panne", pos: [74, 0.8, 302], yaw: 0.4 }
  },
  /** Ronde de la cible par époque (boucle fermée, à moins de 40 m de l'origine). */
  routes: {
    sables: [{ p: [3, 0.05, 14], wait: 4 }, { p: [14, 0.05, 10], wait: 0 }, { p: [21, 0.05, -2], wait: 3 }, { p: [13, 0.05, -13], wait: 0 }, { p: [0, 0.05, -17], wait: 4 }, { p: [13, 0.05, -13], wait: 0 }, { p: [21, 0.05, -2], wait: 1 }, { p: [14, 0.05, 10], wait: 0 }],
    tempete: [{ p: [0, 0.05, 22], wait: 3 }, { p: [15, 0.05, 13], wait: 0 }, { p: [21, 0.05, -4], wait: 2 }, { p: [9, 0.05, -17], wait: 1 }, { p: [-10, 0.05, -15], wait: 3 }, { p: [-19, 0.05, -8], wait: 0 }, { p: [-19, 0.05, 6], wait: 2 }, { p: [-10, 0.05, 11.5], wait: 0 }]
  },
  /** Meilleur trajet connu (s). */
  par: { piste: 32.3, cimetiere: 28, canyon: 27.5, relais: 29.4, radar: 31.3, hangars: 25.9, forage: 30.4, convoi: 31.7 },
  /** Véhicules garés (données pures ; voir docs/CONTRATS.md). */
  vehicules: [
    { id: "desert-1", type: "4x4", pos: [4.6, 0.1, -321], yaw: 3.14 },
    { id: "desert-2", type: "moto", pos: [-239, 1.6, -124], yaw: -2.05 },
    { id: "desert-3", type: "moto", pos: [-180, -15.8, 187], yaw: -1.35 },
    { id: "desert-4", type: "berline", pos: [250, 2.05, 124.5], yaw: 0.32 },
    { id: "desert-5", type: "4x4", pos: [166, 24.1, -250], yaw: -1.6 },
    { id: "desert-6", type: "4x4", pos: [190, 0.1, -62], yaw: 1.57 },
    { id: "desert-7", type: "camion", pos: [-40, 3.1, 283], yaw: -0.75 },
    { id: "desert-11", type: "4x4", pos: [-46, 3.1, 276.5], yaw: -0.8, eras: ["tempete"] },
    { id: "desert-8", type: "camion", pos: [84, 1.05, 311], yaw: 1.4 },
    { id: "desert-9", type: "moto", pos: [47, -0.1, 184], yaw: 0.1 },
    { id: "desert-10", type: "berline", pos: [-292, 3.35, 40], yaw: 0 }
  ]
};

// src/world/layout.js
var MAP = { size: 480, waterY: 0, killY: -14 };
var LAKE = { x: 0, z: 225, rx: 130, rz: 52, depth: 9 };
var SPAWNS_INSTITUT = {
  quai: { name: "Quai Sud", pos: [0, 2.1, 166], yaw: 0 },
  labyrinthe: { name: "Labyrinthe", pos: [-132, 14.1, -112], yaw: -2.36 },
  crete: { name: "Cr\xEAte des antennes", pos: [40, 50.1, -170], yaw: 2.9 },
  debris: { name: "D\xE9bris fig\xE9s", pos: [178, 30.1, -30], yaw: 1.57 },
  hangar: { name: "Hangar 7", pos: [140, 12.1, 132], yaw: 0.8 },
  foret: { name: "For\xEAt noire", pos: [-178, 22.1, 60], yaw: -1.57 },
  ravin: { name: "Ravin", pos: [-92, 5.1, 150], yaw: -0.6 },
  barrage: { name: "Barrage", pos: [128, 38.1, -140], yaw: 2.4 }
};
var ERAS_INSTITUT = {
  nuit: { name: "J+0, 23 h 40", label: "Nuit d\u2019orage", time: "night", weather: "storm", decay: 1 },
  crepuscule: { name: "J\u221230, 20 h 10", label: "Cr\xE9puscule rouge", time: "dusk", weather: "ash", decay: 0.75 },
  zenith: { name: "J\u2212180, 12 h 00", label: "Z\xE9nith", time: "noon", weather: "clear", decay: 0.45 },
  neige: { name: "J\u2212300, 08 h 20", label: "Aube de neige", time: "winter", weather: "snow", decay: 0.2 },
  aube: { name: "J\u2212365, 06 h 05", label: "Le jour d\u2019avant", time: "morning", weather: "mist", decay: 0 }
};
var ROUTES_INSTITUT = {
  nuit: [{ p: [0, 26, 18], wait: 3 }, { p: [18, 26, 0], wait: 2 }, { p: [0, 26, -18], wait: 3 }, { p: [-18, 26, 0], wait: 2 }],
  crepuscule: [{ p: [13, 26, 13], wait: 4 }, { p: [18, 26, 0], wait: 0 }, { p: [13, 26, -13], wait: 4 }, { p: [18, 26, 0], wait: 0 }],
  zenith: [{ p: [0, 20, 34], wait: 2 }, { p: [24, 20, 24], wait: 2 }, { p: [34, 20, 0], wait: 2 }, { p: [24, 20, 24], wait: 0 }],
  neige: [{ p: [-18, 26, 0], wait: 3 }, { p: [-13, 26, -13], wait: 1 }, { p: [0, 26, -18], wait: 3 }, { p: [-13, 26, -13], wait: 1 }],
  aube: [{ p: [0, 26, 14], wait: 8 }, { p: [6, 26, 13], wait: 3 }]
};
var PAR_INSTITUT = { quai: 23.6, labyrinthe: 26, crete: 24.7, debris: 24, hangar: 24.8, foret: 24.8, ravin: 25.9, barrage: 28 };
var VEHICULES_INSTITUT = [
  // places calculées par dev/level/garer.mjs : sol plat, volume libre, hors des trajets et des rondes, 45 m d'élan devant le capot
  { id: "quai-4x4", type: "4x4", pos: [-19.4, 2.05, 168.4], yaw: 2.094 },
  { id: "quai-camion", type: "camion", pos: [23.1, 2.05, 167.5], yaw: -2.094, eras: ["nuit", "crepuscule", "zenith", "aube"] },
  { id: "ravin-4x4", type: "4x4", pos: [-90.8, 5.05, 140.4], yaw: 0.785 },
  { id: "hangar-camion", type: "camion", pos: [116.9, 12.05, 114.9], yaw: 2.356, eras: ["crepuscule", "zenith", "neige", "aube"] },
  { id: "hangar-4x4", type: "4x4", pos: [110, 12.05, 118.2], yaw: 2.356 },
  { id: "foret-motoneige", type: "motoneige", pos: [-173.9, 22, 71.8], yaw: -1.832, eras: ["neige", "aube"] },
  { id: "foret-4x4", type: "4x4", pos: [-173.9, 22, 71.8], yaw: -1.832, eras: ["nuit", "crepuscule", "zenith"] },
  { id: "crete-motoneige", type: "motoneige", pos: [43.6, 50.05, -155.1], yaw: 2.094 },
  { id: "barrage-4x4", type: "4x4", pos: [126.2, 38.05, -130.3], yaw: -2.356 },
  { id: "noyau-4x4", type: "4x4", pos: [41.3, 20, 24.6], yaw: 2.88 },
  { id: "noyau-motoneige", type: "motoneige", pos: [-29, 20.02, 28], yaw: -1.92, eras: ["neige"] }
];
var marque = (o, site) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, { ...v, site }]));
var SITES = { institut: { id: "institut", name: "Institut L\xE9t\xE9", ...MAP, coeur: { r: 46 }, lac: LAKE }, ville: VILLE.site, desert: DESERT.site };
var ERAS = { ...marque(ERAS_INSTITUT, "institut"), ...marque(VILLE.eras, "ville"), ...marque(DESERT.eras, "desert") };
var SPAWNS = { ...marque(SPAWNS_INSTITUT, "institut"), ...marque(VILLE.spawns, "ville"), ...marque(DESERT.spawns, "desert") };
var TARGET_ROUTES = { ...ROUTES_INSTITUT, ...VILLE.routes, ...DESERT.routes };
var PAR = { ...PAR_INSTITUT, ...VILLE.par, ...DESERT.par };
var VEHICULES = [...VEHICULES_INSTITUT.map((v) => ({ ...v, site: "institut" })), ...VILLE.vehicules.map((v) => ({ ...v, site: "ville" })), ...DESERT.vehicules.map((v) => ({ ...v, site: "desert" }))];
var siteDe = (era2) => SITES[ERAS[era2]?.site] ?? SITES.institut;
var spawnsDe = (era2) => Object.keys(SPAWNS).filter((k) => SPAWNS[k].site === siteDe(era2).id);

// src/vehicles/types.js
var TYPES = {
  berline: {
    caisse: [36e-4, 52e-4, 9.5],
    nom: "Berline Orsay 1600",
    masse: 1250,
    taille: [1.8, 1.43, 4.55],
    roues: [[-0.76, 0.325, -1.38, 0.325, 1, 0, 0], [0.76, 0.325, -1.38, 0.325, 1, 0, 0], [-0.76, 0.325, 1.32, 0.325, 0, 1, 1], [0.76, 0.325, 1.32, 0.325, 0, 1, 1]],
    coque: [[-0.45, 0.62, -1.82, 0.42], [0.45, 0.62, -1.82, 0.42], [-0.47, 0.62, -0.6, 0.42], [0.47, 0.62, -0.6, 0.42], [-0.47, 0.62, 0.6, 0.42], [0.47, 0.62, 0.6, 0.42], [-0.45, 0.62, 1.82, 0.42], [0.45, 0.62, 1.82, 0.42], [-0.32, 1.08, -0.1, 0.33], [0.32, 1.08, -0.1, 0.33], [-0.32, 1.08, 0.75, 0.33], [0.32, 1.08, 0.75, 0.33]],
    boites: [[0, 0.6, 0, 1.76, 0.72, 4.45], [0, 1.16, 0.32, 1.4, 0.5, 2.1]],
    a: 11.5,
    vmax: 41,
    arriere: 11,
    frein: 21,
    adh: 1.28,
    ressort: 2.1,
    amorti: 0.42,
    course: 0.17,
    cdg: 0.42,
    roulis: 0.5,
    inertie: [1.35, 1.45, 0.75],
    braque: 0.6,
    surf: { snow: 0.92 },
    oeil: [-0.36, 1.17, 0.16],
    siege: [-0.36, 0.46, 0.3],
    volant: [-0.36, 0.86, -0.42, 0.185, 0.42],
    pedales: [-0.36, 0.3, -0.98],
    places: 1,
    vie: 100,
    rapports: 5,
    regimes: [900, 6400],
    son: "quatre"
  },
  "4x4": {
    caisse: [46e-4, 68e-4, 8],
    nom: "Tout-terrain Mistral",
    masse: 1750,
    taille: [1.86, 1.88, 4.2],
    roues: [[-0.79, 0.4, -1.3, 0.4, 1, 1, 0], [0.79, 0.4, -1.3, 0.4, 1, 1, 0], [-0.79, 0.4, 1.25, 0.4, 0, 1, 1], [0.79, 0.4, 1.25, 0.4, 0, 1, 1]],
    coque: [[-0.46, 0.82, -1.62, 0.42], [0.46, 0.82, -1.62, 0.42], [-0.5, 0.82, -0.5, 0.42], [0.5, 0.82, -0.5, 0.42], [-0.5, 0.82, 0.6, 0.42], [0.5, 0.82, 0.6, 0.42], [-0.46, 0.82, 1.62, 0.42], [0.46, 0.82, 1.62, 0.42], [-0.42, 1.46, -0.3, 0.4], [0.42, 1.46, -0.3, 0.4], [-0.42, 1.46, 1.3, 0.4], [0.42, 1.46, 1.3, 0.4]],
    boites: [[0, 0.82, 0, 1.8, 0.84, 4.1], [0, 1.54, 0.62, 1.62, 0.64, 2.7]],
    a: 10.5,
    vmax: 34,
    arriere: 10,
    frein: 19,
    adh: 1.22,
    ressort: 1.75,
    amorti: 0.38,
    course: 0.3,
    cdg: 0.56,
    roulis: 0.62,
    inertie: [1.3, 1.4, 0.8],
    braque: 0.62,
    surf: { dirt: 1.18, sable: 1.3, snow: 1.3, grass: 1.15, rock: 1.1 },
    oeil: [-0.4, 1.56, 0.12],
    siege: [-0.4, 0.84, 0.28],
    volant: [-0.4, 1.23, -0.42, 0.2, 0.5],
    pedales: [-0.4, 0.62, -0.92],
    places: 1,
    vie: 140,
    rapports: 4,
    regimes: [750, 4800],
    son: "six"
  },
  moto: {
    caisse: [26e-4, 0, 10],
    nom: "Moto Aubrac 650",
    masse: 210,
    taille: [0.78, 1.18, 2.16],
    roues: [[0, 0.32, -0.74, 0.32, 1, 0, 0], [0, 0.32, 0.7, 0.32, 0, 1, 1]],
    coque: [[0, 0.62, -0.72, 0.3], [0, 0.7, 0, 0.32], [0, 0.72, 0.72, 0.28], [0, 1.2, 0.12, 0.27]],
    boites: [[0, 0.62, 0, 0.42, 0.72, 1.9]],
    a: 15.5,
    vmax: 45,
    arriere: 4,
    frein: 20,
    adh: 1.32,
    ressort: 2.2,
    amorti: 0.5,
    course: 0.2,
    cdg: 0.55,
    roulis: 0,
    inertie: [0.75, 0.75, 0.45],
    braque: 0.62,
    deux: true,
    surf: { dirt: 1.12, snow: 0.85 },
    oeil: [0, 1.5, 0.08],
    siege: [0, 0.82, 0.3],
    volant: [0, 1.02, -0.36, 0.33, 1.2],
    pedales: [0, 0.34, 0.22],
    places: 1,
    vie: 70,
    rapports: 6,
    regimes: [1300, 9800],
    son: "mono"
  },
  camion: {
    caisse: [5e-3, 62e-4, 6.2],
    nom: "Camion Vercors 7 t",
    masse: 7e3,
    taille: [2.4, 2.92, 6.9],
    roues: [[-1, 0.5, -2.15, 0.5, 1, 0, 0], [1, 0.5, -2.15, 0.5, 1, 0, 0], [-1, 0.5, 1.85, 0.5, 0, 1, 1], [1, 0.5, 1.85, 0.5, 0, 1, 1]],
    coque: [[-0.62, 1, -2.88, 0.55], [0.62, 1, -2.88, 0.55], [-0.62, 1, -1.2, 0.52], [0.62, 1, -1.2, 0.52], [-0.65, 1.05, 0.6, 0.52], [0.65, 1.05, 0.6, 0.52], [-0.65, 1.05, 2.9, 0.52], [0.65, 1.05, 2.9, 0.52], [-0.62, 2.3, -2.7, 0.55], [0.62, 2.3, -2.7, 0.55], [-0.66, 2.3, -0.6, 0.52], [0.66, 2.3, -0.6, 0.52], [-0.66, 2.3, 2.85, 0.52], [0.66, 2.3, 2.85, 0.52]],
    boites: [[0, 1.7, -2.6, 2.3, 2.3, 1.75], [0, 1.85, 1, 2.38, 2.1, 4.9]],
    a: 6.8,
    vmax: 27,
    arriere: 7,
    frein: 15,
    adh: 1.12,
    ressort: 1.7,
    amorti: 0.5,
    course: 0.24,
    cdg: 0.8,
    roulis: 0.45,
    inertie: [2, 2.1, 1.05],
    braque: 0.58,
    surf: { snow: 1.05 },
    oeil: [-0.62, 2.25, -2.17],
    siege: [-0.62, 1.58, -2.08],
    volant: [-0.62, 1.92, -2.74, 0.25, 0.95],
    pedales: [-0.62, 1.28, -3],
    places: 1,
    vie: 260,
    rapports: 6,
    regimes: [550, 2500],
    son: "diesel"
  },
  motoneige: {
    caisse: [34e-4, 4e-3, 10],
    nom: "Motoneige N\xE9v\xE9 600",
    masse: 260,
    taille: [1.14, 1.24, 3],
    roues: [[-0.47, 0.2, -1.02, 0.2, 1, 0, 0], [0.47, 0.2, -1.02, 0.2, 1, 0, 0], [-0.2, 0.24, 0.72, 0.24, 0, 1, 1], [0.2, 0.24, 0.72, 0.24, 0, 1, 1]],
    glisse: true,
    coque: [[-0.3, 0.5, -0.95, 0.28], [0.3, 0.5, -0.95, 0.28], [0, 0.58, -0.2, 0.36], [0, 0.58, 0.6, 0.33], [0, 0.56, 1.1, 0.3], [0, 1.12, 0.1, 0.27]],
    boites: [[0, 0.56, 0.1, 0.62, 0.66, 2.5]],
    a: 14,
    vmax: 38,
    arriere: 5,
    frein: 17,
    adh: 1.12,
    ressort: 2,
    amorti: 0.5,
    course: 0.24,
    cdg: 0.42,
    roulis: 0.1,
    inertie: [0.95, 0.95, 0.5],
    braque: 0.6,
    surf: { snow: 2.05, dirt: 0.9, grass: 1, concrete: 0.62, metal: 0.55, rock: 0.62 },
    oeil: [0, 1.5, 0.28],
    siege: [0, 0.84, 0.5],
    volant: [0, 1.06, -0.22, 0.32, 1.15],
    pedales: [0, 0.36, 0.02],
    places: 1,
    vie: 80,
    rapports: 1,
    regimes: [1500, 8200],
    son: "deuxtemps"
  }
};
var TYPES_PERMIS = Object.keys(TYPES);
var BORNES = { pas: 7, seconde: 62, monte: 34, moyenne: 48 };

// src/game/causalite.js
var MAX_ACTES = 160;
var RANG = { x: 0, b: 1, g: 2, p: 3, k: 4 };
var cleanActs = (a) => Array.isArray(a) ? a.filter((x) => x && RANG[x.a] < 4 && typeof x.k === "string" && x.k.length <= 40 && Number.isFinite(x.t) && x.t >= 0).slice(0, MAX_ACTES).map((x) => ({ a: x.a, k: x.k, t: x.t, ...typeof x.c === "string" && x.c.length <= 40 ? { c: x.c } : null })) : [];

// src/vehicles/trace.js
var HZ = 10;
var N = 7;
var APRES = 5;
var RAC = Math.SQRT1_2;
var ID = /^[a-z0-9-]{1,24}$/;
var B64 = /^[A-Za-z0-9+/]*={0,2}$/;
var MAX = 4e4;
var deballe = (s) => {
  const b = atob(s), u = new Uint8Array(b.length);
  for (let i = 0; i < u.length; i++) u[i] = b.charCodeAt(i);
  return new Int16Array(u.buffer, 0, u.length >> 1);
};
function deplie(d, o, q2) {
  const m = d[o] & 1 | (d[o + 1] & 1) << 1, a = (d[o] >> 1) / 16383 * RAC, b = (d[o + 1] >> 1) / 16383 * RAC, c = (d[o + 2] >> 1) / 16383 * RAC, w = Math.sqrt(Math.max(0, 1 - a * a - b * b - c * c));
  if (m === 0) {
    q2.x = w;
    q2.y = a;
    q2.z = b;
    q2.w = c;
  } else if (m === 1) {
    q2.x = a;
    q2.y = w;
    q2.z = b;
    q2.w = c;
  } else if (m === 2) {
    q2.x = a;
    q2.y = b;
    q2.z = w;
    q2.w = c;
  } else {
    q2.x = a;
    q2.y = b;
    q2.z = c;
    q2.w = w;
  }
  return q2;
}
var Trajet = class {
  constructor(e) {
    Object.assign(this, { i: e.i, k: e.k, a: e.a, b: e.b, x: e.x ?? null, c: e.c ?? 0 });
    this.d = deballe(e.d);
    this.n = Math.floor(this.d.length / N);
    this.fin = this.a + (this.n - 1) / HZ;
  }
  at(t, o) {
    const d = this.d, f = Math.max(0, Math.min((t - this.a) * HZ, this.n - 1)), i = Math.min(this.n - 1, Math.floor(f)), j = Math.min(i + 1, this.n - 1), h = Math.max(0, i - 1), l = Math.min(j + 1, this.n - 1), k = f - i, a = i * N, b = j * N, H = h * N, L2 = l * N;
    const C = (q3) => {
      const p0 = d[H + q3], p1 = d[a + q3], p2 = d[b + q3], p3 = d[L2 + q3];
      if (Math.abs(p2 - p1) > 480) return k < 0.5 ? p1 : p2;
      return p1 + 0.5 * k * (p2 - p0 + k * (2 * p0 - 5 * p1 + 4 * p2 - p3 + k * (3 * (p1 - p2) + p3 - p0)));
    };
    o.x = C(0) / 60;
    o.y = C(1) / 60;
    o.z = C(2) / 60;
    const v = i === j ? 0 : HZ / 60;
    o.vx = (d[b] - d[a]) * v;
    o.vy = (d[b + 1] - d[a + 1]) * v;
    o.vz = (d[b + 2] - d[a + 2]) * v;
    deplie(d, a + 3, A);
    deplie(d, b + 3, B);
    const s = A.x * B.x + A.y * B.y + A.z * B.z + A.w * B.w < 0 ? -1 : 1, q2 = o.q;
    let m = 0;
    for (const c of ["x", "y", "z", "w"]) {
      q2[c] = A[c] + (B[c] * s - A[c]) * k;
      m += q2[c] * q2[c];
    }
    m = 1 / Math.sqrt(m || 1);
    q2.x *= m;
    q2.y *= m;
    q2.z *= m;
    q2.w *= m;
    const e = d[a + 6], g = d[b + 6];
    lisEtat(e, o);
    o.braque += ((g & 31) / 15.5 - 1 - o.braque) * k;
    o.regime += ((g >> 5 & 31) / 31 - o.regime) * k;
    return o;
  }
};
var A = { x: 0, y: 0, z: 0, w: 1 };
var B = { x: 0, y: 0, z: 0, w: 1 };
function lisEtat(e, o) {
  o.braque = (e & 31) / 15.5 - 1;
  o.regime = (e >> 5 & 31) / 31;
  o.derape = (e >> 10 & 7) / 7;
  o.frein = !!(e & 1 << 13);
  o.klaxon = !!(e & 1 << 14);
  return o;
}
function validVeh(v) {
  if (v == null) return true;
  if (!Array.isArray(v) || !v.length || v.length > 12) return false;
  let tot = 0, fin = -1;
  for (const e of v) {
    if (!e || typeof e !== "object" || typeof e.i !== "string" || !ID.test(e.i) || !Object.hasOwn(TYPES, e.k) || !nb(e.a) || !nb(e.b) || e.b < e.a || e.a < fin - 0.01 || typeof e.d !== "string" || !B64.test(e.d) || e.d.length % 4 || e.x != null && !nb(e.x) || e.c != null && !(Number.isInteger(e.c) && e.c >= 0 && e.c < 16)) return false;
    tot += e.d.length;
    const o = Math.floor(e.d.length * 3 / 4) - (e.d.endsWith("==") ? 2 : e.d.endsWith("=") ? 1 : 0);
    if (o % (2 * N) || o < 4 * N) return false;
    const n = o / (2 * N) / HZ;
    if (n > e.b - e.a + APRES + 1 || n < (e.b - e.a) * 0.6 - 1) return false;
    fin = e.b;
  }
  return tot <= MAX;
}
var nb = (x) => Number.isFinite(x) && x >= 0 && x < 600;
function checkVeh(veh, pose2, n, departs) {
  if (!validVeh(veh)) return "v\xE9hicule illisible";
  const vus = /* @__PURE__ */ new Map();
  for (const e of veh ?? []) {
    const T = new Trajet(e), src = departs.find((v) => v.id === e.i), o = { q: {} };
    if (!src || src.type !== e.k) return "v\xE9hicule inconnu";
    const d = T.d, de2 = vus.get(e.i) ?? src.pos;
    if (Math.hypot(d[0] / 60 - de2[0], d[2] / 60 - de2[2]) > (vus.has(e.i) ? 40 : 14)) return "v\xE9hicule d\xE9plac\xE9";
    for (let i = N; i < d.length; i += N) if (Math.hypot(d[i] - d[i - N], d[i + 1] - d[i + 1 - N], d[i + 2] - d[i + 2 - N]) / 60 > BORNES.pas) return "v\xE9hicule trop vite";
    for (let t = e.a + 0.3; t < Math.min(e.b, n / 15) - 0.3; t += 0.4) {
      const p = pose2(Math.min(n - 1, Math.round(t * 15)));
      T.at(t, o);
      if (Math.hypot(p[0] - o.x, p[1] - o.y, p[2] - o.z) > 9) return "conducteur absent";
    }
    const z = d.length - N;
    vus.set(e.i, [d[z] / 60, d[z + 1] / 60, d[z + 2] / 60]);
  }
  return "";
}
var aBord = (veh, t) => {
  for (const e of veh ?? []) if (t >= e.a - 2.8 && t <= e.b + 1.2) return true;
  return false;
};
var MAX_NET = 80;
var lisActes = (s) => {
  try {
    const L2 = JSON.parse(atob(s));
    return Array.isArray(L2) ? cleanActs(L2.slice(0, MAX_NET).map((e) => Array.isArray(e) ? { a: e[0], k: e[1], t: e[2], c: e[3] } : null)) : [];
  } catch {
    return [];
  }
};
function decoud(s) {
  if (typeof s !== "string") return { data: "", veh: null };
  const P2 = s.split("*"), fin = P2.length > 1 && P2.at(-1)[0] === "." ? lisActes(P2.pop().slice(1)) : null, acts = fin?.length ? { acts: fin } : null;
  if (P2.length === 1) return { data: P2[0], veh: null, ...acts };
  const veh = P2.slice(1, 14).map((x) => {
    const [i, k, a, b, X, c, d] = x.split(":");
    return { i, k, a: a === "" ? NaN : +a, b: b === "" ? NaN : +b, d, ...X ? { x: +X } : null, ...c ? { c: +c } : null };
  });
  return { data: P2[0], veh, ...acts };
}

// src/game/recorder.js
var HZ2 = 15;
var N2 = 6;
function unpack(s) {
  const b = atob(s), u = new Uint8Array(b.length);
  for (let i = 0; i < u.length; i++) u[i] = b.charCodeAt(i);
  return new Int16Array(u.buffer, 0, u.length >> 1);
}
var Playback = class {
  constructor(rec) {
    this.rec = rec;
    this.d = unpack(rec.data);
    this.n = Math.floor(this.d.length / N2);
    this.time = rec.time;
  }
  at(t, o = {}) {
    const d = this.d, f = Math.max(0, Math.min(t * HZ2, this.n - 1)), i = Math.floor(f), j = Math.min(i + 1, this.n - 1), k = f - i, a = i * N2, b = j * N2;
    if (!this.n) return Object.assign(o, { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, flags: 0, vx: 0, vy: 0, vz: 0, done: true });
    const L2 = (q2) => d[a + q2] + (d[b + q2] - d[a + q2]) * k;
    o.x = L2(0) / 60;
    o.y = L2(1) / 60;
    o.z = L2(2) / 60;
    let dy = (d[b + 3] - d[a + 3]) / 1e4;
    dy = Math.atan2(Math.sin(dy), Math.cos(dy));
    o.yaw = d[a + 3] / 1e4 + dy * k;
    o.pitch = L2(4) / 1e4;
    o.flags = d[a + 5];
    o.vx = (d[b] - d[a]) / 60 * HZ2;
    o.vy = (d[b + 1] - d[a + 1]) / 60 * HZ2;
    o.vz = (d[b + 2] - d[a + 2]) / 60 * HZ2;
    o.done = t >= this.time;
    return o;
  }
};

// src/net/causality.js
var EARLY = 0.8;
var ECART = 3.6;
var perdu = (g, t) => (g?.der ?? []).some((a) => t >= a && t <= a + ECART);
var JOUEUR = 0;
var TRACE = 1;
var FIN = 2;
var ordre = (a, b) => a.t - b.t || a.q - b.q || b.n - a.n || (a.by < b.by ? -1 : +(a.by > b.by));
var roundOf = (gid2) => +gid2.split(".")[1] || 0;
var inacheve = (g) => g.fini === 0;
function deroule(ghosts, plan) {
  const at = new Map(ghosts.map((g) => [g.id, g])), ev = [], mort = /* @__PURE__ */ new Map(), viol = /* @__PURE__ */ new Map();
  for (const g of ghosts) {
    if (plan && g.dead) ev.push({ q: JOUEUR, v: g.id, by: g.dead, t: g.deadAt, n: 0 });
    if (inacheve(g)) ev.push({ q: FIN, v: g.id, by: "", t: g.time, n: 0 });
    const n = roundOf(g.id);
    for (const k of g.kills ?? []) {
      const v = at.get(k.g);
      if (v && roundOf(v.id) < n) ev.push({ q: TRACE, v: v.id, by: g.id, t: inacheve(v) ? k.t : Math.min(k.t, Math.max(0, v.time - EARLY)), n });
    }
  }
  for (const e of ev.sort(ordre)) {
    if (mort.has(e.v)) continue;
    if (e.q === JOUEUR) {
      mort.set(e.v, { t: e.t, by: e.by, live: true });
      continue;
    }
    if (viol.has(e.v)) continue;
    if (e.q === FIN) viol.set(e.v, e.t);
    else if (!mort.has(e.by) && !viol.has(e.by) && !(plan && perdu(at.get(e.by), e.t))) mort.set(e.v, { t: e.t, by: e.by, live: false });
    else if (plan && (viol.has(e.by) || perdu(at.get(e.by), e.t) || plan.get(e.v)?.by === e.by)) viol.set(e.v, e.t);
  }
  return { mort, viol };
}
function destins(ghosts, { era: era2, lieu, violet: violet2 } = {}) {
  const { mort, viol } = deroule(ghosts, deroule(ghosts, null).mort), out = /* @__PURE__ */ new Map();
  for (const g of ghosts) {
    const m = mort.get(g.id) ?? null, t0 = viol.get(g.id) ?? null;
    let traj = null, tir = inacheve(g) ? null : g.time;
    if (t0 !== null) {
      const p = (inacheve(g) && t0 === g.time ? g.bout : null) ?? lieu?.(g.id, t0) ?? g.bout;
      traj = p && violet2?.({ gid: g.id, era: era2, t0, p }) || null;
      tir = traj?.T ?? null;
    }
    out.set(g.id, { mort: m, violet: t0, traj, tir: tir !== null && m && m.t <= tir ? null : tir });
  }
  return out;
}
function killsOf(ghosts, id2, time, fate = destins(ghosts)) {
  const a = [];
  for (const g of ghosts) {
    const { mort: m, violet: v } = fate.get(g.id);
    if (m?.live && m.by === id2 && m.t <= time && !(v !== null && v <= m.t)) a.push({ g: g.id, t: m.t });
  }
  return a;
}
var HZ3 = 15;
var L = 16;
var dix = (v) => Math.round(v * 10) / 10 + 0;
var pose = (d, t) => {
  const n = Math.floor(d.length / L);
  if (!n) return null;
  const i = Math.max(0, Math.min(n - 1, Math.floor(t * HZ3))), o = new Playback({ data: d.slice(i * L, (i + 2) * L), time: 0 }).at(t - i / HZ3);
  return [dix(o.x), dix(o.y), dix(o.z)];
};
var lieuDe = (lire) => (gid2, t) => {
  const s = lire(gid2);
  return s ? pose(decoud(s).data, t) : null;
};
var finDe = (texte) => Math.round(Math.max(0, Math.floor(decoud(texte).data.length / L) - 1) / HZ3 * 1e3) / 1e3;
var boutDe = (texte) => pose(decoud(texte).data, 1e6);

// src/net/protocol.js
var VERSION = 5;
var MAX_PLAYERS = 8;
var MAX_GHOSTS = 8;
var CHUNK = 3e3;
var MAX_REC = 1e5;
var MAX_CHUNKS = Math.ceil(MAX_REC / CHUNK);
var PHASES = ["lobby", "load", "count", "run", "check", "result", "podium"];
var COLORS = ["#f2c94c", "#7bd389", "#c58cf0", "#f08cae", "#5b8def", "#c9b28f", "#b7e04a", "#e6e6e6"];
var CODE_LETTERS = "ABCDEFGHJKLMNPQRTUVWXY";
var CODE_RE = new RegExp(`^[${CODE_LETTERS}]{4}$`);
var ID_RE = /^[A-Za-z0-9_-]{1,40}$/;
var GID_RE = /^\d{1,4}\.\d{1,2}\.[A-Za-z0-9_-]{1,40}$/;
var B64_RE = /^[A-Za-z0-9+/]*={0,2}$/;
var TOKEN_RE = /^[a-f0-9]{32}$/;
function makeCode(rng = cryptoRandom) {
  let s = "";
  for (let i = 0; i < 4; i++) s += CODE_LETTERS[Math.floor(rng() * CODE_LETTERS.length)];
  return s;
}
function cryptoRandom() {
  return globalThis.crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296;
}
function cleanName(s) {
  const t = String(s ?? "").slice(0, 200).normalize("NFC").replace(/[\p{C}\p{Zl}\p{Zp}\p{M}\u115F\u1160\u3164\uFFA0]/gu, "").replace(/\s+/g, " ").trim();
  return [...t].slice(0, 16).join("").trim() || "Agent";
}
function hash(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}
var chunksOf = (len2) => Math.max(1, Math.ceil(len2 / CHUNK));
var int = (a, b) => (v) => Number.isInteger(v) && v >= a && v <= b;
var num = (a, b) => (v) => typeof v === "number" && v >= a && v <= b;
var str = (a, b) => (v) => typeof v === "string" && v.length >= a && v.length <= b;
var re = (r) => (v) => typeof v === "string" && v.length <= 64 && r.test(v);
var bool = (v) => typeof v === "boolean";
var opt = (f) => Object.assign((v) => f(v), { opt: true });
var list = (f, max) => (v) => Array.isArray(v) && v.length <= max && v.every(f);
var tuple = (...fs) => (v) => Array.isArray(v) && v.length === fs.length && fs.every((f, i) => f(v[i]));
var oneOf = (o) => (v) => typeof v === "string" && Object.hasOwn(o, v);
var either = (...fs) => (v) => fs.some((f) => f(v));
var lit = (x) => (v) => v === x;
var id = re(ID_RE);
var id0 = either(lit(""), id);
var gid = re(GID_RE);
var era = oneOf(ERAS);
var spawn = oneOf(SPAWNS);
var spawn0 = either(lit(""), spawn);
var ms = num(0, 1e14);
var sec = num(0, 600);
var q = opt(int(1, 1e9));
var state = (v) => typeof v === "string" && (v.length === 24 || v.length === 36) && B64_RE.test(v);
var REC_RE = /^[A-Za-z0-9+/=*:.-]*$/;
var morceau = (max) => (v) => typeof v === "string" && v.length <= max && REC_RE.test(v);
var CLE_RE = /^(fut|bonbonne|vehicule):[A-Za-z0-9:.,_-]{1,30}$/;
var color = int(0, COLORS.length - 1);
var len = int(0, MAX_REC);
var h32 = int(0, 4294967295);
var pos = tuple(num(-500, 500), num(-200, 500), num(-500, 500));
var P_FIELDS = ["id", "name", "color", "score", "st", "ready", "on", "time", "place", "gain", "half", "ds", "lat", "kills", "wins", "len", "hash", "bad"];
var G_FIELDS = ["id", "owner", "name", "color", "time", "spawn", "len", "hash", "dead", "deadAt", "kills", "fini", "bout", "der"];
var P = tuple(id, str(1, 40), color, int(0, 9999), int(0, 5), int(0, 1), int(0, 1), sec, int(0, 8), int(0, 99), int(0, 1), ms, int(0, 9999), int(0, 999), int(0, 99), len, h32, str(0, 16));
var G = tuple(gid, id, str(1, 40), color, sec, spawn, len, h32, id0, sec, list(tuple(int(0, MAX_GHOSTS - 1), sec), MAX_GHOSTS), int(0, 1), pos, int(0, 4096 * 4096 - 1));
var plieEcarts = (L2) => L2.slice(0, 2).reduce((n, t, i) => n + (Math.round(t * 4) + 1) * 4096 ** i, 0);
var deplieEcarts = (n) => [n % 4096, Math.floor(n / 4096)].filter(Boolean).map((x) => (x - 1) / 4);
var C2A = {
  hello: { v: int(1, 999), name: str(0, 64), code: opt(re(CODE_RE)), token: opt(re(TOKEN_RE)) },
  hi: { v: int(1, 999), name: str(0, 64), q },
  bye: { q },
  ping: { c: num(0, 1e14), l: int(0, 9999) },
  ready: { b: bool, q },
  start: { era: opt(era), rounds: opt(int(1, 5)), q },
  ld: { r: int(1, 5), q },
  st: { s: state },
  fin: { r: int(1, 5), time: sec, len: int(16, MAX_REC), hash: h32, fini: opt(int(0, 1)), q },
  // fini 0 : parcours rendu après la manche, sans avoir tué la cible
  out: { r: int(1, 5), q },
  gk: { g: gid, at: sec, q },
  gd: { g: gid, at: sec, q },
  hit: { to: id, p: pos, q },
  hk: { k: int(1, 1e9), ok: bool, q },
  bo: { k: re(CLE_RE), q },
  rc: { g: gid, i: int(0, MAX_CHUNKS - 1), n: int(1, MAX_CHUNKS), d: morceau(CHUNK) },
  rq: { g: gid, m: list(int(0, MAX_CHUNKS - 1), MAX_CHUNKS) }
};
var A2C = {
  welcome: { id, token: re(TOKEN_RE), code: re(CODE_RE), now: ms },
  err: { k: str(1, 20) },
  ak: { a: list(int(1, 1e9), 64) },
  pong: { c: num(0, 1e14), s: ms },
  ps: { a: list(tuple(id, state), MAX_PLAYERS) },
  hq: { k: int(1, 1e9), by: id, p: pos },
  be: { by: id, k: re(CLE_RE) },
  // explosion en direct
  S: { e: int(1, 1e6), v: int(1, 1e9), a: ms, n: int(0, 9999), c: re(CODE_RE), h: id0, p: oneOf(Object.fromEntries(PHASES.map((x) => [x, 1]))), r: int(0, 5), R: int(1, 5), E: era, sp: spawn0, o: list(spawn, 8), at: ms, dl: ms, u: ms, P: list(P, MAX_PLAYERS), G: list(G, MAX_GHOSTS) },
  rc: C2A.rc,
  rq: C2A.rq,
  bye: C2A.bye
};
function check(m, table) {
  if (!m || typeof m !== "object" || Array.isArray(m) || typeof m.t !== "string" || !Object.hasOwn(table, m.t)) return null;
  const s = table[m.t];
  for (const k of Object.keys(m)) if (k !== "t" && !Object.hasOwn(s, k)) return null;
  for (const k in s) {
    const has = Object.hasOwn(m, k);
    if (has ? !s[k](m[k]) : !s[k].opt) return null;
  }
  return m;
}
function decode(text, table, max = 8192) {
  if (typeof text !== "string" || text.length > max) return null;
  try {
    return check(JSON.parse(text), table);
  } catch {
    return null;
  }
}
var toObj = (fields, a) => {
  const o = {};
  for (let i = 0; i < fields.length; i++) o[fields[i]] = a[i];
  return o;
};
var toArr = (fields, o) => fields.map((f) => o[f]);
var buf = new Uint8Array(27);
var pied = buf.subarray(0, 18);
var dv = new DataView(buf.buffer);
var rb = new Uint8Array(27);
var rv = new DataView(rb.buffer);
var chunk = (g, data, i) => ({ t: "rc", g, i, n: chunksOf(data.length), d: data.slice(i * CHUNK, (i + 1) * CHUNK) });
var RecStore = class {
  constructor(max = 48) {
    this.max = max;
    this.done = /* @__PURE__ */ new Map();
    this.part = /* @__PURE__ */ new Map();
  }
  put(g, data) {
    this.part.delete(g);
    this.done.delete(g);
    this.done.set(g, data);
    while (this.done.size > this.max) this.done.delete(this.done.keys().next().value);
  }
  /** Vrai si ce morceau termine l'enregistrement. */
  add({ g, i, n, d }) {
    if (this.done.has(g) || i >= n || (i < n - 1 ? d.length !== CHUNK : !d.length)) return false;
    let p = this.part.get(g);
    if (!p || p.n !== n) {
      this.part.set(g, p = { n, got: 0, a: new Array(n).fill(null) });
      if (this.part.size > 16) this.part.delete(this.part.keys().next().value);
    }
    if (p.a[i] === null) {
      p.a[i] = d;
      p.got++;
    }
    if (p.got < n) return false;
    this.put(g, p.a.join(""));
    return true;
  }
  /** Données complètes et conformes à meta, sinon null (un contenu altéré est jeté, donc redemandé). */
  get(m) {
    const d = this.done.get(m.id);
    if (d === void 0) return null;
    if (d.length === m.len && hash(d) === m.hash) return d;
    this.done.delete(m.id);
    return null;
  }
  missing(m) {
    const p = this.part.get(m.id), n = chunksOf(m.len), a = [];
    for (let i = 0; i < n; i++) if (!p || p.n !== n || p.a[i] === null) a.push(i);
    return a;
  }
  got(g) {
    return this.done.has(g) ? 1e9 : this.part.get(g)?.got ?? 0;
  }
  keep(ids) {
    for (const m of [this.done, this.part]) for (const k of [...m.keys()]) if (!ids.has(k)) m.delete(k);
  }
  clear() {
    this.done.clear();
    this.part.clear();
  }
};

// src/net/match.js
var POINTS = [10, 7, 5, 4, 3, 2, 1, 1];
var RULES = { rounds: 5, minPlayers: 2, desync: 2e3, desyncEvery: 4e3 };
var TIMING = { load: 2e4, count: 4e3, limit: 24e4, finish: 2e4, late: 700, check: 7e3, rendre: 3e3, result: 8e3, grace: 15e3, minTime: 4, slack: 0.4, slackMax: 2.5 };
var PLAUSIBLE = { step: 5, second: 32, climb: 24, average: 18, spawnDist: 8, respawns: 12, fill: 0.6, extra: 20 };
var SURPLACE = 15;
function checkRun(texte, time, spawnId) {
  const { data, veh } = decoud(texte);
  let d;
  try {
    d = unpack(data);
  } catch {
    return "illisible";
  }
  const N3 = 6, HZ4 = 15, n = d.length / N3, sp = SPAWNS[spawnId]?.pos, bord = (SITES[SPAWNS[spawnId]?.site]?.size ?? 0) / 2 + 10;
  if (!sp || !Number.isInteger(n) || n < 2 || atob(data).length !== d.length * 2) return "illisible";
  if (n > time * HZ4 + PLAUSIBLE.extra || n < time * HZ4 * PLAUSIBLE.fill - 4) return "dur\xE9e";
  const near = (i) => Math.hypot(d[i] / 60 - sp[0], d[i + 1] / 60 - sp[1], d[i + 2] / 60 - sp[2]) < PLAUSIBLE.spawnDist;
  if (!near(0)) return "d\xE9part";
  if (veh) {
    const why = checkVeh(veh, (k) => [d[k * N3] / 60, d[k * N3 + 1] / 60, d[k * N3 + 2] / 60], n, VEHICULES.filter((v) => v.site === SPAWNS[spawnId].site));
    if (why) return why;
  }
  const win = new Float32Array(HZ4), up = new Float32Array(HZ4);
  let sum = 0, climb = 0, total = 0, respawns = 0, roule = 0;
  for (let k = 0; k < n; k++) {
    const i = k * N3, x = d[i] / 60, y = d[i + 1] / 60, z = d[i + 2] / 60;
    if (Math.abs(x) > bord || Math.abs(z) > bord || y < -40 || y > 200 || Math.abs(d[i + 4]) > 16e3 || d[i + 5] < 0 || d[i + 5] > 255) return "hors carte";
    if (!k) continue;
    const j = i - N3, dx = x - d[j] / 60, dy = y - d[j + 1] / 60, dz = z - d[j + 2] / 60;
    let h = Math.hypot(dx, dz), v = dy;
    if (Math.hypot(h, dy) > (veh && aBord(veh, k / HZ4) ? BORNES.pas : PLAUSIBLE.step)) {
      if (!near(i) || ++respawns > PLAUSIBLE.respawns) return "t\xE9l\xE9portation";
      h = 0;
      v = 0;
    }
    const w = k % HZ4;
    sum += h - win[w];
    win[w] = h;
    climb += v - up[w];
    up[w] = v;
    total += h;
    const v1 = veh && (aBord(veh, k / HZ4) || aBord(veh, k / HZ4 - 1));
    if (v1) roule++;
    if (sum > (v1 ? BORNES.seconde : PLAUSIBLE.second) || climb > (v1 ? BORNES.monte : PLAUSIBLE.climb)) return "vitesse";
  }
  return total / Math.max(1, time) > PLAUSIBLE.average + (BORNES.moyenne - PLAUSIBLE.average) * Math.min(1, roule / n) ? "vitesse" : "";
}
function bouge(texte, spawnId) {
  const d = unpack(decoud(texte).data), s = SPAWNS[spawnId].pos;
  for (let i = 0; i + 2 < d.length; i += 6) if (Math.hypot(d[i] / 60 - s[0], d[i + 1] / 60 - s[1], d[i + 2] / 60 - s[2]) >= SURPLACE) return true;
  return false;
}
var garde = (ghosts) => [...ghosts].sort((a, b) => b.fini - a.fini || (a.fini ? a.time - b.time : manche(b) - manche(a) || b.time - a.time)).slice(0, MAX_GHOSTS);
var manche = (g) => +g.id.split(".")[1];
var newPlayer = (id2, name, color2) => ({ id: id2, name, color: color2, score: 0, st: 0, ready: 0, on: 1, time: 0, place: 0, gain: 0, half: 0, ds: 0, lat: 0, kills: 0, wins: 0, len: 0, hash: 0, bad: "", offAt: 0, ok: false, rendu: 0 });
var DU = 1;
var ANNONCE = 2;
var WAIT = 0;
var LOAD = 1;
var LOADED = 2;
var RUN = 3;
var DONE = 4;
var OUT = 5;
var Match = class _Match {
  /** strict : une arrivée sans enregistrement valable ne compte pas (serveur). nav : { navPrete, violet } de src/nav ; lire(gid) : enregistrement reçu. Sans eux, un violet dévie mais ne tire pas. */
  constructor({ code, rng = Math.random, timing = {}, strict = true, nav = null, lire = () => null }) {
    this.nav = nav;
    this.lire = lire;
    this.finRendre = 0;
    this.code = code;
    this.rng = rng;
    this.T = { ...TIMING, ...timing };
    this.strict = strict;
    this.epoch = 1;
    this.rev = 1;
    this.no = 0;
    this.hostId = "";
    this.phase = "lobby";
    this.round = 0;
    this.rounds = RULES.rounds;
    this.era = "nuit";
    this.spawn = "";
    this.order = [];
    this.at = this.deadline = this.until = 0;
    this.players = /* @__PURE__ */ new Map();
    this.ghosts = [];
    this.fresh = [];
  }
  #touch() {
    this.rev++;
  }
  #list(f) {
    const a = [];
    for (const p of this.players.values()) if (!f || f(p)) a.push(p);
    return a;
  }
  gid(id2) {
    return `${this.no}.${this.round}.${id2}`;
  }
  elapsed(now2) {
    return (now2 - this.at) / 1e3;
  }
  // ---------- présence ----------
  join(id2, name, now2) {
    let p = this.players.get(id2);
    if (p) {
      if (!p.on) this.online(id2, true, now2);
      return "";
    }
    if (this.players.size >= MAX_PLAYERS) return "full";
    const base = cleanName(name), names = new Set(this.#list().map((p2) => p2.name));
    let n = base;
    for (let i = 2; names.has(n); i++) n = [...base].slice(0, 13).join("") + " " + i;
    const used = new Set(this.#list().map((p2) => p2.color));
    let c = COLORS.findIndex((_, i) => !used.has(i));
    if (c < 0) c = 0;
    this.players.set(id2, p = newPlayer(id2, n, c));
    if (this.phase === "load") p.st = LOAD;
    this.#electHost();
    this.#touch();
    return "";
  }
  online(id2, on, now2) {
    const p = this.players.get(id2);
    if (!p || !!p.on === on) return;
    p.on = +on;
    p.offAt = on ? 0 : now2;
    if (on && this.phase === "load" && p.st === WAIT) p.st = LOAD;
    this.#electHost();
    this.#touch();
  }
  leave(id2) {
    if (this.players.delete(id2)) {
      this.#electHost();
      this.#touch();
    }
  }
  #electHost() {
    if (this.fixedHost) {
      this.hostId = this.fixedHost;
      return;
    }
    if (!this.players.get(this.hostId)?.on) this.hostId = (this.#list((p) => p.on)[0] ?? this.#list()[0])?.id ?? "";
  }
  latency(id2, ms2) {
    const p = this.players.get(id2);
    if (p) p.lat = Math.min(9999, ms2);
  }
  // ---------- commandes des joueurs ----------
  ready(id2, b) {
    const p = this.players.get(id2);
    if (p && p.ready !== +b) {
      p.ready = +b;
      this.#touch();
    }
  }
  /** Départ ou revanche. Rend '' ou une raison. */
  start(id2, { era: era2, rounds } = {}, now2) {
    if (id2 !== this.hostId || this.phase !== "lobby" && this.phase !== "podium") return "refus";
    if (this.#list((p) => p.on).length < RULES.minPlayers) return "joueurs";
    this.no = (this.no + 1) % 1e4;
    this.round = 0;
    this.rounds = rounds ?? RULES.rounds;
    this.ghosts = [];
    this.fresh = [];
    if (era2 && ERAS[era2]) this.era = era2;
    const o = spawnsDe(this.era);
    for (let i = o.length - 1; i > 0; i--) {
      const j = Math.floor(this.rng() * (i + 1));
      [o[i], o[j]] = [o[j], o[i]];
    }
    this.order = o;
    for (const p of this.players.values()) {
      p.score = p.kills = p.wins = 0;
    }
    this.#nextRound(now2);
    return "";
  }
  #nextRound(now2) {
    this.round++;
    this.spawn = this.order[(this.round - 1) % this.order.length];
    this.phase = "load";
    this.until = now2 + this.T.load;
    this.at = this.deadline = 0;
    this.fresh = [];
    for (const g of this.ghosts) {
      g.dead = "";
      g.deadAt = 0;
      g.der = [];
    }
    for (const p of this.players.values()) Object.assign(p, { st: p.on ? LOAD : WAIT, time: 0, place: 0, gain: 0, half: 0, ds: 0, len: 0, hash: 0, bad: "", ok: false, rendu: 0, ready: 0 });
    this.#touch();
  }
  loaded(id2, r) {
    const p = this.players.get(id2);
    if (p && r === this.round && this.phase === "load" && p.st === LOAD) {
      p.st = LOADED;
      this.#touch();
    }
  }
  /** Heure retenue : celle du joueur, corrigée si elle est trop belle par rapport à l'horloge de l'autorité. */
  #judge(p, t, now2) {
    const e = this.elapsed(now2);
    return Math.min(e, Math.max(t, e - Math.min(this.T.slackMax, this.T.slack + p.lat / 1e3)));
  }
  finish(id2, { r, time, len: len2, hash: hash2, fini = 1 }, now2) {
    const p = this.players.get(id2);
    if (!p || r !== this.round) return;
    if (this.phase === "check") {
      if (p.rendu === DU && time <= this.elapsed(now2) + 1.5) {
        Object.assign(p, { len: len2, hash: hash2, rendu: ANNONCE });
        this.#touch();
      }
      return;
    }
    if (p.st !== RUN || this.phase !== "run" || !fini) return;
    const e = this.elapsed(now2), t = this.#judge(p, time, now2);
    if (time > e + 1.5 || time < e - 10 || t < this.T.minTime) return this.#reject(p, "temps");
    if (this.deadline && this.at + t * 1e3 > this.deadline + 300) return;
    Object.assign(p, { st: DONE, time: Math.round(t * 1e3) / 1e3, len: len2, hash: hash2 });
    if (!this.deadline) this.deadline = Math.min(now2 + this.T.finish, this.at + this.T.limit);
    this.#touch();
  }
  /** Abandon ; une fois la manche finie : « rien à rendre ». */
  giveUp(id2, r) {
    const p = this.players.get(id2);
    if (p && r === this.round && this.phase === "check") p.rendu = 0;
    if (p && r === this.round && p.st === RUN && this.phase === "run") {
      p.st = OUT;
      this.#touch();
    }
  }
  #reject(p, why) {
    p.st = OUT;
    p.time = 0;
    p.ok = false;
    p.bad = why;
    if (!this.#list((p2) => p2.st === DONE).length && this.phase === "run") this.deadline = 0;
    this.#touch();
  }
  /** Joueurs arrivés dont l'enregistrement manque encore. */
  awaiting() {
    return this.phase === "run" || this.phase === "check" ? this.#list((p) => p.st === DONE && !p.ok) : [];
  }
  /** Joueurs sans la cible dont le parcours est attendu, ou en route. On ne les attend pas longtemps, et jamais s'ils sont partis. */
  rendus() {
    return this.phase === "check" ? this.#list((p) => p.rendu && p.on) : [];
  }
  /** L'enregistrement de ce joueur est-il annoncé et encore à recevoir ? */
  attend(id2) {
    const p = this.players.get(id2);
    return !!p && (p.st === DONE ? !p.ok && (this.phase === "run" || this.phase === "check") : p.rendu === ANNONCE && this.phase === "check");
  }
  #fantome(p, time, fini, bout) {
    this.fresh.push({ id: this.gid(p.id), owner: p.id, name: p.name, color: p.color, time, spawn: this.spawn, len: p.len, hash: p.hash, dead: "", deadAt: 0, kills: [], fini, bout, der: [] });
  }
  /** L'autorité a reçu un enregistrement entier et intact. */
  recording(id2, data) {
    if (!this.attend(id2)) return;
    const p = this.players.get(id2);
    if (p.rendu) {
      p.rendu = 0;
      const fin = finDe(data);
      if (fin >= this.T.minTime && !checkRun(data, fin, this.spawn) && bouge(data, this.spawn)) this.#fantome(p, fin, 0, boutDe(data));
      return;
    }
    const why = checkRun(data, p.time, this.spawn);
    if (why) return this.#reject(p, why);
    p.ok = true;
    this.#fantome(p, p.time, 1, boutDe(data));
  }
  /** Destins de la manche (src/net/causality.js), avec les heures de tir des violets. */
  destins() {
    return destins(this.ghosts, { era: this.era, lieu: lieuDe(this.lire), violet: this.nav?.violet });
  }
  ghostKill(id2, gid2, t, now2) {
    const p = this.players.get(id2), g = this.ghosts.find((g2) => g2.id === gid2);
    if (!p || !g || g.dead || this.phase !== "run" || p.st !== RUN && p.st !== DONE) return;
    const at = Math.round(Math.max(0, this.#judge(p, t, now2)) * 1e3) / 1e3;
    if (destins(this.ghosts).get(gid2).mort?.t <= at) return;
    g.dead = id2;
    g.deadAt = at;
    p.kills++;
    const o = this.players.get(g.owner);
    if (o && o !== p && o.score > 0) {
      o.score--;
      p.score++;
    }
    this.#touch();
  }
  /** Fantôme touché sans être tué : il sort de sa course un instant, au plus deux fois par manche. */
  ghostDerange(id2, gid2, t, now2) {
    const p = this.players.get(id2), g = this.ghosts.find((g2) => g2.id === gid2);
    if (!p || !g || g.dead || this.phase !== "run" || p.st !== RUN || g.der.length > 1) return;
    const at = Math.round(Math.max(0, this.#judge(p, t, now2)) * 4) / 4;
    if (g.der.some((a) => Math.abs(a - at) < ECART)) return;
    g.der.push(at);
    this.#touch();
  }
  /** Un tir sur un ami est-il recevable ? L'ami touché confirme ensuite chez lui. */
  canHit(by, to, now2) {
    const a = this.players.get(by), b = this.players.get(to);
    return !!a && !!b && a !== b && this.phase === "run" && a.st === RUN && b.st === RUN && !!b.on && now2 >= a.ds && now2 >= b.ds - RULES.desync + RULES.desyncEvery;
  }
  desync(by, to, now2) {
    if (!this.canHit(by, to, now2)) return false;
    this.players.get(to).ds = now2 + RULES.desync;
    this.#touch();
    return true;
  }
  // ---------- déroulé ----------
  tick(now2) {
    for (const p of [...this.players.values()]) if (!p.on && now2 - p.offAt > this.T.grace) this.leave(p.id);
    const act = this.#list((p) => p.st !== WAIT);
    switch (this.phase) {
      case "load":
        if (now2 >= this.until || act.length && act.every((p) => p.st === LOADED || !p.on)) {
          this.phase = "count";
          this.at = now2 + this.T.count;
          this.until = this.at;
          for (const p of act) p.st = RUN;
          this.#touch();
        }
        break;
      case "count":
        if (now2 >= this.at) {
          this.phase = "run";
          this.until = this.at + this.T.limit;
          this.#touch();
        }
        break;
      case "run": {
        const end = this.deadline || this.at + this.T.limit;
        if (!act.some((p) => p.st === RUN) || now2 > end + this.T.late) {
          this.phase = "check";
          this.until = now2 + this.T.check;
          this.finRendre = now2 + this.T.rendre;
          for (const p of act) {
            if (p.st === RUN) p.st = OUT;
            p.rendu = p.st === OUT && !p.bad ? DU : 0;
          }
          this.#touch();
        }
        break;
      }
      case "check": {
        if (this.awaiting().length && now2 < this.until || this.rendus().length && now2 < this.finRendre) break;
        const d = this.destins();
        if (this.nav && !this.nav.navPrete(this.era) && now2 < Math.max(this.until, this.finRendre) && [...d.values()].some((x) => x.violet !== null)) break;
        this.#score(now2, d);
        break;
      }
      case "result":
        if (now2 >= this.until) {
          if (this.round >= this.rounds || this.#list((p) => p.on).length < RULES.minPlayers) {
            this.phase = "podium";
            this.until = 0;
            this.#touch();
          } else this.#nextRound(now2);
        }
    }
  }
  #score(now2, fate) {
    if (this.strict) for (const p of this.awaiting()) this.#reject(p, "parcours");
    this.#list((p) => p.st === DONE).sort((a, b) => a.time - b.time).forEach((p, i) => {
      p.place = i + 1;
      p.half = +[...fate.values()].some((d) => d.tir !== null && d.tir < p.time);
      p.gain = p.half ? Math.ceil(POINTS[i] / 2) : POINTS[i];
      p.score += p.gain;
      if (!i) p.wins++;
    });
    for (const f of this.fresh) f.kills = killsOf(this.ghosts, f.owner, f.fini ? f.time : Infinity, fate).map((k) => k.t > f.time ? { ...k, t: f.time } : k);
    this.ghosts = garde([...this.ghosts, ...this.fresh]);
    this.fresh = [];
    const left = new Set(this.ghosts.map((g) => g.id));
    for (const g of this.ghosts) g.kills = g.kills.filter((k) => left.has(k.g));
    this.phase = "result";
    this.until = now2 + this.T.result;
    this.#touch();
  }
  // ---------- état absolu ----------
  snapshot(now2) {
    return {
      t: "S",
      e: this.epoch,
      v: this.rev,
      a: Math.round(now2),
      n: this.no,
      c: this.code,
      h: this.hostId,
      p: this.phase,
      r: this.round,
      R: this.rounds,
      E: this.era,
      sp: this.spawn,
      o: this.order,
      at: Math.round(this.at),
      dl: Math.round(this.deadline),
      u: Math.round(this.until),
      P: this.#list().map((p) => toArr(P_FIELDS, { ...p, ds: Math.round(p.ds) })),
      G: this.ghosts.map((g, _, a) => toArr(G_FIELDS, { ...g, der: plieEcarts(g.der), kills: g.kills.map((k) => [a.findIndex((v) => v.id === k.g), k.t]) }))
    };
  }
  /** Relève de l'hôte : reprend le match à partir du dernier état reçu. */
  static restore(S, host, now2, opts) {
    const m = new _Match({ code: S.c, ...opts });
    Object.assign(m, { epoch: S.e + 1, rev: 1, no: S.n, phase: S.p, round: S.r, rounds: S.R, era: S.E, spawn: S.sp, order: [...S.o], at: S.at, deadline: S.dl, until: S.u, fixedHost: host, hostId: host });
    for (const a of S.P) {
      const p = { ...newPlayer(), ...toObj(P_FIELDS, a) };
      if (!p.on) p.offAt = now2;
      if (S.p === "check" && p.st === OUT && !p.bad) p.rendu = p.len ? ANNONCE : DU;
      m.players.set(p.id, p);
    }
    m.ghosts = S.G.map((a) => readGhost(a, S.G));
    if (m.phase === "check") {
      m.until = Math.max(m.until, now2 + 3e3);
      m.finRendre = now2 + m.T.rendre;
    }
    if (m.phase === "load") m.until = Math.max(m.until, now2 + 5e3);
    return m;
  }
};
function readGhost(a, G2) {
  const g = toObj(G_FIELDS, a);
  g.der = deplieEcarts(g.der);
  g.kills = g.kills.filter(([i]) => G2[i] && G2[i] !== a).map(([i, t]) => ({ g: G2[i][0], t }));
  return g;
}

// src/nav/cible.js
var SP = 1.3;
var WAITYAW = Math.PI;
var wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
var smooth = (a, b, x) => {
  let t = (x - a) / (b - a);
  t = t < 0 ? 0 : t > 1 ? 1 : t;
  return t * t * (3 - 2 * t);
};
function compile(route) {
  const S = [];
  let T = 0;
  const n = route.length;
  for (let i = 0; i < n; i++) {
    const a = route[i], b = route[(i + 1) % n], dx = b.p[0] - a.p[0], dz = b.p[2] - a.p[2], L2 = Math.sqrt(dx * dx + dz * dz), walk = L2 / SP + 0.5;
    S.push({ t: T, wait: a.wait, walk, a: a.p, b: b.p, yaw: Math.atan2(-dx, -dz) });
    T += a.wait + walk;
  }
  return { S, T };
}
var routes = Object.fromEntries(Object.entries(TARGET_ROUTES).map(([k, r]) => [k, compile(r)]));
function targetAt(id2, t, out = {}) {
  const R = routes[id2] ?? routes.nuit;
  t = Math.max(0, t) % R.T;
  let i = R.S.length - 1;
  while (i > 0 && R.S[i].t > t) i--;
  const s = R.S[i], u = t - s.t, prev = R.S[(i - 1 + R.S.length) % R.S.length].yaw;
  const tw = u - s.wait, W = s.walk, ac = 0.5, L2 = SP * (W - ac);
  let d = 0, v = 0;
  if (tw > 0) {
    if (tw < ac) {
      v = SP * tw / ac;
      d = 0.5 * SP * tw * tw / ac;
    } else if (tw < W - ac) {
      v = SP;
      d = SP * (tw - ac / 2);
    } else {
      const r = W - tw;
      v = SP * r / ac;
      d = L2 - 0.5 * SP * r * r / ac;
    }
  }
  const k = d / L2, dx = (s.b[0] - s.a[0]) / L2, dz = (s.b[2] - s.a[2]) / L2;
  out.x = s.a[0] + (s.b[0] - s.a[0]) * k;
  out.y = s.a[1] + (s.b[1] - s.a[1]) * k;
  out.z = s.a[2] + (s.b[2] - s.a[2]) * k;
  out.vx = dx * v;
  out.vz = dz * v;
  out.i = i;
  out.k = k;
  const mid = s.wait > 1.6 ? WAITYAW : s.yaw, w1 = s.wait > 1.6 ? smooth(0.1, 1.1, u) : smooth(-0.2, 0.8, u + 0.2), w2 = smooth(s.wait - 0.7, s.wait + 0.3, u);
  let y = prev + wrap(mid - prev) * w1;
  y += wrap(s.yaw - y) * w2;
  out.yaw = y;
  out.wait = u < s.wait;
  return out;
}
var jalons = (id2) => {
  let o = 0;
  return (routes[id2] ?? routes.nuit).S.map((s) => {
    const x = s.b[0] - s.a[0], z = s.b[2] - s.a[2], n = Math.max(1, Math.round(Math.sqrt(x * x + z * z))), r = { o, n };
    o += n;
    return r;
  });
};

// src/nav/graphe.js
var MARCHE = 0;
var SAUT = 2;
function vol(genre, l, dy, k) {
  return (genre === SAUT ? 4 * k * (1 - k) * (0.25 + l * 0.12 + (dy > 0 ? dy * 0.45 : 0)) : 0) + dy * (dy < 0 ? k * k : k);
}
var dureeVol = (l, dy) => {
  const c = Math.sqrt(Math.abs(dy) / 10) + (dy > 0 ? 0.25 : 0.1), h = l / 7.4;
  return c > h ? c : h;
};
function lis(era2, b64) {
  const s = atob(b64);
  let p = 0;
  const v = () => {
    let x2 = 0, d = 0, b;
    do {
      b = s.charCodeAt(p++);
      x2 |= (b & 127) << d;
      d += 7;
    } while (b & 128);
    return x2;
  }, z = () => {
    const x2 = v();
    return x2 & 1 ? -(x2 + 1) / 2 : x2 / 2;
  };
  const n = v(), np = v(), nj = v(), x = new Int32Array(n), y = new Int32Array(n), zz = new Int32Array(n), L2 = [];
  for (let i = 0, a = 0, b = 0, c = 0; i < n; i++) {
    x[i] = (a += z()) * 100;
    zz[i] = (c += z()) * 100;
    y[i] = b += z();
  }
  for (let i = 0; i < n; i++) for (let e = v(), j = i; e > 0; e--) {
    const q2 = v(), g = q2 % 7;
    j += (q2 - g) / 7;
    if (g === 0) L2.push([i, j, 0], [j, i, 0]);
    else if (g & 1) L2.push([i, j, g >> 1]);
    else L2.push([j, i, (g >> 1) - 1]);
  }
  const deb = new Int32Array(n + 1), m = L2.length, vers = new Int32Array(m), long = new Int32Array(m), genre = new Uint8Array(m), prec = new Int32Array(n + 1), de2 = new Int32Array(m), parVers = new Int32Array(m);
  L2.sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]);
  L2.forEach(([a, b, g], i) => {
    const dx = x[a] - x[b], dy = y[a] - y[b], dz = zz[a] - zz[b];
    deb[a + 1]++;
    prec[b + 1]++;
    de2[i] = a;
    vers[i] = b;
    genre[i] = g;
    long[i] = Math.round(Math.sqrt(dx * dx + dy * dy + dz * dz)) + (dy < 0 ? -dy : 0) + (g ? 250 : 0);
  });
  for (let i = 0; i < n; i++) {
    deb[i + 1] += deb[i];
    prec[i + 1] += prec[i];
  }
  const w = prec.slice();
  for (let i = 0; i < m; i++) parVers[w[vers[i]]++] = i;
  const postes = [], no = nj + 7 >> 3;
  for (let i = 0, a = 0; i < np; i++) {
    a += v();
    const vus = new Uint8Array(no);
    for (let k = 0; k < no; k++) vus[k] = s.charCodeAt(p++);
    postes.push({ n: a, vus });
  }
  const gene = new Uint8Array(n).fill(1), R = TARGET_ROUTES[era2];
  for (let i = 0; i < R.length; i++) {
    const a = R[i].p, b = R[(i + 1) % R.length].p;
    for (let k = 0; k < 8; k++) for (let q2 = 0; q2 < n; q2++) {
      const dx = x[q2] / 100 - a[0] - (b[0] - a[0]) * k / 8, dz = zz[q2] / 100 - a[2] - (b[2] - a[2]) * k / 8;
      if (dx * dx + dz * dz < 100) gene[q2] = 2;
    }
  }
  return { era: era2, n, x, y, z: zz, deb, vers, long, genre, de: de2, prec, parVers, postes, jalons: jalons(era2), nj, gene };
}
var O = {};
function voit(g, poste, t) {
  targetAt(g.era, t, O);
  const j = g.jalons[O.i], k = Math.floor(O.k * j.n), i = j.o + (k < j.n ? k < 0 ? 0 : k : j.n - 1);
  return !!(poste.vus[i >> 3] >> (i & 7) & 1);
}

// src/nav/index.js
var LIRE = { nuit: () => Promise.resolve().then(() => (init_nuit(), nuit_exports)), crepuscule: () => Promise.resolve().then(() => (init_crepuscule(), crepuscule_exports)), zenith: () => Promise.resolve().then(() => (init_zenith(), zenith_exports)), neige: () => Promise.resolve().then(() => (init_neige(), neige_exports)), aube: () => Promise.resolve().then(() => (init_aube(), aube_exports)), averse: () => Promise.resolve().then(() => (init_averse(), averse_exports)), soir: () => Promise.resolve().then(() => (init_soir(), soir_exports)), sables: () => Promise.resolve().then(() => (init_sables(), sables_exports)), tempete: () => Promise.resolve().then(() => (init_tempete(), tempete_exports)) };
var prets = /* @__PURE__ */ new Map();
var encours = /* @__PURE__ */ new Map();
var cache = /* @__PURE__ */ new Map();
function chargeNav(era2) {
  if (prets.has(era2) || !Object.hasOwn(LIRE, era2)) return Promise.resolve();
  let p = encours.get(era2);
  if (!p) encours.set(era2, p = (async () => {
    for (let e = 0; ; e++) try {
      prets.set(era2, lis(era2, (await LIRE[era2]()).default));
      return;
    } catch (x) {
      if (e > 2) throw x;
      await new Promise((r) => setTimeout(r, 500 * 2 ** e));
    }
  })().finally(() => encours.delete(era2)));
  return p;
}
var navPrete = (era2) => prets.has(era2);
var mele = (h) => {
  h = Math.imul(h ^ h >>> 16, 73244475);
  h = Math.imul(h ^ h >>> 16, 73244475);
  return (h ^ h >>> 16) >>> 0;
};
var graine = (s) => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return mele(h);
};
var de = (s) => {
  let a = s | 0;
  return () => {
    a = a + 1831565813 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
};
function chemins(g, cout, src, retour) {
  const D = new Float64Array(g.n).fill(Infinity), P2 = new Int32Array(g.n).fill(-1), fait = new Uint8Array(g.n), deb = retour ? g.prec : g.deb, H = [], avant = (a, b) => H[a] < H[b] || H[a] === H[b] && I[a] < I[b], I = [], troc = (a, b) => {
    let t = H[a];
    H[a] = H[b];
    H[b] = t;
    t = I[a];
    I[a] = I[b];
    I[b] = t;
  };
  const mets = (d, n) => {
    let i = H.length;
    H.push(d);
    I.push(n);
    while (i) {
      const p = i - 1 >> 1;
      if (!avant(i, p)) break;
      troc(i, p);
      i = p;
    }
  };
  D[src] = 0;
  mets(0, src);
  while (H.length) {
    const d = H[0], a = I[0], h = H.pop(), n = I.pop();
    if (H.length) {
      H[0] = h;
      I[0] = n;
      let i = 0;
      for (; ; ) {
        let c = 2 * i + 1;
        if (c >= H.length) break;
        if (c + 1 < H.length && avant(c + 1, c)) c++;
        if (!avant(c, i)) break;
        troc(c, i);
        i = c;
      }
    }
    if (fait[a]) continue;
    fait[a] = 1;
    for (let e = deb[a]; e < deb[a + 1]; e++) {
      const q2 = retour ? g.parVers[e] : e, b = retour ? g.de[q2] : g.vers[q2], c = d + cout[q2];
      if (c < D[b]) {
        D[b] = c;
        P2[b] = q2;
        mets(c, b);
      }
    }
  }
  return { D, P: P2 };
}
var M = 90 * 100;
function trace(g, cout, dep, poste, aller, r, s) {
  const re2 = chemins(g, cout, poste, true), pas = [], haltes = [], cherche = (D, base2, bas, haut, sel) => {
    const L2 = [];
    for (let i = 0; i < g.n; i++) {
      const x = D[i] + re2.D[i] - base2;
      if (x >= bas && x <= haut && D[i] > 5 * M && re2.D[i] > 5 * M && g.gene[i] === 1) L2.push([mele(s + sel ^ Math.imul(i, 2654435761)), i]);
    }
    L2.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    return L2;
  };
  const jusque = (P3, a) => {
    const L2 = [];
    for (let e; (e = P3[a]) >= 0; a = g.de[e]) L2.push(e);
    return L2.reverse();
  }, depuis = (a) => {
    const L2 = [];
    for (let e; (e = re2.P[a]) >= 0; a = g.vers[e]) L2.push(e);
    return L2;
  };
  const sec2 = (P3, w2) => {
    let a = P3[w2], b = re2.P[w2];
    for (let k = 0; k < 4 && a >= 0 && b >= 0; k++) {
      if (g.de[a] === g.vers[b]) return true;
      if (k & 1) a = P3[g.de[a]];
      else b = re2.P[g.vers[b]];
    }
    return false;
  }, choisis = (P3, L2) => {
    for (let k = 0; k < L2.length && k < 24; k++) if (!sec2(P3, L2[k][1])) return L2[k][1];
    return L2.length ? L2[0][1] : -1;
  };
  const base = aller.D[poste], court = base < 35 * M;
  let w = choisis(aller.P, cherche(aller.D, base, 5 * M, court ? 34 * M : 22 * M, 1)), P2 = aller.P;
  if (w >= 0) {
    pas.push(...jusque(P2, w));
    haltes.push(pas.length);
    if (court || r() < 0.35) {
      const d = chemins(g, cout, w, false), x = choisis(d.P, cherche(d.D, re2.D[w], 5 * M, 24 * M, 2));
      if (x >= 0) {
        pas.push(...jusque(d.P, x));
        haltes.push(pas.length);
        w = x;
      }
    }
    pas.push(...depuis(w));
  } else pas.push(...depuis(dep));
  return { pas, haltes };
}
function deroule2(g, dep, pas, haltes, r) {
  const N3 = [dep, ...pas.map((e) => g.vers[e])], p = N3.map((i) => [g.x[i] / 100, g.y[i] / 100, g.z[i] / 100]), n = N3.length, Q = [], H = [], halte = new Set(haltes), lg = (a, b) => {
    const x = a[0] - b[0], y = a[1] - b[1], z = a[2] - b[2];
    return Math.sqrt(x * x + y * y + z * z);
  }, mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
  let suite = 0, allure = 7;
  const croise = (d) => {
    if ((suite -= d) <= 0) {
      suite = 9 + r() * 18;
      const k = r();
      allure = k < 0.25 ? 6.1 + r() * 0.6 : k < 0.7 ? 6.8 + r() * 0.8 : 7.8 + r() * 0.6;
    }
    return allure;
  };
  const pose2 = (q2, v, vol2) => {
    const L2 = Q[Q.length - 1];
    if (!vol2 && L2 && !L2[5]) {
      const d = lg(L2, q2);
      if (d < 0.02) {
        if (v < L2[3]) L2[3] = v;
        return;
      }
      const m2 = Math.ceil(d / 0.6);
      for (let i = 1; i < m2; i++) Q.push([...mix(L2, q2, i / m2), croise(d / m2), 0, 0]);
    }
    Q.push([q2[0], q2[1], q2[2], v, 0, 0]);
  };
  pose2(p[0], 0);
  H.push(0);
  for (let i = 1; i < n; i++) {
    const e = pas[i - 1], a = p[i - 1], b = p[i], air = g.genre[e] !== MARCHE;
    if (air) {
      const dx = b[0] - a[0], dz = b[2] - a[2], l = Math.sqrt(dx * dx + dz * dz), dy = b[1] - a[1], T = dureeVol(l, dy), v2 = l / T, m2 = 10;
      let L2 = Q[Q.length - 1];
      L2[3] = L2[3] < v2 ? L2[3] : v2;
      L2[4] = T / m2;
      L2[5] = 1;
      for (let k = 1; k <= m2; k++) {
        const q2 = k / m2;
        Q.push([a[0] + dx * q2, a[1] + vol(g.genre[e], l, dy, q2), a[2] + dz * q2, v2, k < m2 ? T / m2 : 0, k < m2 ? 1 : 0]);
      }
      if (halte.has(i) || i === n - 1) Q[Q.length - 1][3] = 0;
      if (halte.has(i)) H.push(Q.length - 1);
      continue;
    }
    if (i === n - 1) {
      pose2(b, 0);
      continue;
    }
    const c = p[i + 1];
    if (g.genre[pas[i]] !== MARCHE) {
      pose2(b, 6);
      if (halte.has(i)) {
        Q[Q.length - 1][3] = 0;
        H.push(Q.length - 1);
      }
      continue;
    }
    const la = lg(a, b), lb = lg(b, c), pli = Math.abs((b[1] - a[1]) / la - (c[1] - b[1]) / lb) > 0.15 ? 0.5 : 1.2, ra = Math.min(pli, la * 0.45), rb2 = Math.min(pli, lb * 0.45), A2 = mix(b, a, ra / la), B2 = mix(b, c, rb2 / lb), cos = ((b[0] - a[0]) * (c[0] - b[0]) + (b[1] - a[1]) * (c[1] - b[1]) + (b[2] - a[2]) * (c[2] - b[2])) / (la * lb), v = cos > 0.9 ? 8.4 : cos > 0.5 ? 7.2 : cos > -0.3 ? 6 : 3.5;
    for (let k = 0; k <= 4; k++) {
      const f = mix(A2, b, k / 4), h = mix(b, B2, k / 4);
      pose2(mix(f, h, k / 4), halte.has(i) && k === 2 ? 0 : Math.min(v, croise(0)));
      if (halte.has(i) && k === 2) H.push(Q.length - 1);
    }
  }
  const m = Q.length, D = new Array(m).fill(0);
  for (let i = 1; i < m; i++) {
    D[i] = lg(Q[i - 1], Q[i]);
    if (!Q[i - 1][5]) {
      const v = Math.sqrt(Q[i - 1][3] * Q[i - 1][3] + 26 * D[i]);
      if (v < Q[i][3]) Q[i][3] = v;
    }
  }
  for (let i = m - 2; i >= 0; i--) if (!Q[i][5]) {
    const v = Math.sqrt(Q[i + 1][3] * Q[i + 1][3] + 32 * D[i + 1]);
    if (v < Q[i][3]) Q[i][3] = v;
  }
  return { X: Q.map((q2, i) => {
    let d = 0;
    if (i < m - 1) {
      const s = q2[3] + Q[i + 1][3];
      d = q2[5] ? q2[4] : 2 * D[i + 1] / (s > 1 ? s : 1);
    }
    return [q2[0], q2[1], q2[2], d, q2[5]];
  }), H };
}
function violet({ gid: gid2, era: era2, t0, p }) {
  const g = prets.get(era2);
  if (!g) return null;
  const t0ms = Math.max(0, Math.round(t0 * 1e3)) || 0, px = Math.round(p[0] * 100) || 0, py = Math.round(p[1] * 100) || 0, pz = Math.round(p[2] * 100) || 0, cle = gid2 + "|" + era2 + "|" + t0ms + "|" + px + "," + py + "," + pz;
  let R = cache.get(cle);
  if (R) return R;
  const s = graine(cle), r = de(s), t1 = t0ms / 1e3;
  let dep = 0, m = Infinity;
  for (let i = 0; i < g.n; i++) {
    const x = g.x[i] - px, y = g.y[i] - py, z = g.z[i] - pz, d = x * x + z * z + 4 * y * y;
    if (d < m) {
      m = d;
      dep = i;
    }
  }
  const cout = new Float64Array(g.vers.length);
  for (let e2 = 0; e2 < cout.length; e2++) {
    const b = g.vers[e2];
    cout[e2] = g.long[e2] * g.gene[b] * (66 + mele(s ^ Math.imul(g.x[b] >> 10, 73856093) ^ Math.imul(g.z[b] >> 10, 19349663)) % 49);
  }
  const aller = chemins(g, cout, dep, false);
  let L2 = [];
  g.postes.forEach((q2, i) => {
    const d = aller.D[q2.n];
    if (q2.n !== dep && d < Infinity) L2.push([d, i]);
  });
  L2.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const assez = L2.filter((q2) => q2[0] >= 14 * M);
  if (assez.length) L2 = assez;
  if (!L2.length) return null;
  const loin = L2[0][0] + 100 * M;
  L2 = L2.filter((q2) => q2[0] <= loin);
  for (let i = L2.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1)), t2 = L2[i];
    L2[i] = L2[j];
    L2[j] = t2;
  }
  for (const q2 of L2) {
    const a = t1 + q2[0] / M / 6.2 + 4;
    let v = 0;
    for (let x = 2; x < 13; x++) if (voit(g, g.postes[q2[1]], a + x)) v++;
    q2.push(v > 2 ? 0 : v ? 1 : 2);
  }
  L2 = [0, 1, 2].flatMap((c2) => L2.filter((q2) => q2[2] === c2));
  let best = null;
  for (let k = 0; k < L2.length && k < 14; k++) {
    const poste = g.postes[L2[k][1]], { pas, haltes } = trace(g, cout, dep, poste.n, aller, r, s + k | 0);
    if (pas.length > 50 && haltes.length < 2) {
      const h = Math.floor(pas.length * (0.3 + r() * 0.4));
      if (Math.abs(h - (haltes[0] ?? -9)) > 6) haltes.push(h);
    }
    const { X: X2, H: H2 } = deroule2(g, dep, pas, haltes, r), pause2 = H2.map((_, i) => i ? 0.45 + r() * 0.75 : 0.3 + r() * 0.5);
    let d = 0;
    for (const q2 of X2) d += q2[3];
    for (const q2 of pause2) d += q2;
    const vise = 3 + r() * 1.4;
    let e2 = 0, T2 = 0;
    const large = H2.length * 1.3, vue = (t2) => voit(g, poste, t2) && voit(g, poste, t2 - 0.3) && voit(g, poste, t2 + 0.3), sur = (lim, bon) => {
      for (const x0 of [vise, 3]) for (e2 = Math.max(0, 2.1 - d); e2 <= lim; e2 += 0.1) for (let x = Math.max(x0, 8 - d - e2); x <= 5.95; x += 0.05) if (bon(t1 + d + e2 + x)) return T2 = t1 + d + e2 + x;
      return 0;
    };
    if (sur(Math.max(large, 2.1 - d), vue)) {
      best = { poste, X: X2, H: H2, pause: pause2, e: e2, T: T2 };
      break;
    }
    if (sur(150, (t2) => voit(g, poste, t2)) && (!best || e2 < best.e)) best = { poste, X: X2, H: H2, pause: pause2, e: e2, T: T2 };
  }
  if (!best) return null;
  const { X, H, pause, e } = best, plus = e / H.length, P2 = [], cap = [], vols = [];
  let t = t1;
  const T = Math.round(best.T * 1e3) / 1e3, c = targetAt(era2, T, {}), n = X.length;
  const dir = X.map((_, i) => {
    let a = i, b = i;
    const x = (q2) => X[q2][0], z = (q2) => X[q2][2];
    for (let k = 0; k < 2; k++) {
      if (b < n - 1) b++;
      if (a > 0 && k < 1) a--;
    }
    return Math.atan2(x(a) - x(b), z(a) - z(b));
  });
  for (let i = 1; i < n; i++) dir[i] = dir[i - 1] + tour(dir[i] - dir[i - 1]);
  const pt = (i, y) => {
    P2.push(t, X[i][0], X[i][1], X[i][2]);
    cap.push(y);
  };
  for (let i = 0; i < n; i++) {
    const h = H.indexOf(i);
    if (h < 0) {
      vols.push(X[i][4]);
      pt(i, dir[i]);
    } else {
      const u = pause[h] + plus, c0 = i ? dir[i - 1] : dir[0], q2 = (r() < 0.5 ? -1 : 1) * (0.5 + r() * 0.8);
      pt(i, c0);
      t += u * 0.3;
      pt(i, c0 + q2);
      t += u * 0.35;
      pt(i, c0 - q2 * 0.6);
      t += u * 0.35;
      pt(i, dir[i]);
      vols.push(0, 0, 0, X[i][4]);
    }
    t += X[i][3];
  }
  R = { T, pts: Float32Array.from(P2), tir: [c.x, c.y + 1.25, c.z], arrivee: P2[P2.length - 4], caps: Float32Array.from(cap), vols: Uint8Array.from(vols) };
  if (cache.size > 63) cache.delete(cache.keys().next().value);
  cache.set(cle, R);
  return R;
}
var tour = (a) => {
  a %= 2 * Math.PI;
  return a > Math.PI ? a - 2 * Math.PI : a < -Math.PI ? a + 2 * Math.PI : a;
};

// src/net/authority.js
var NAV = { chargeNav, navPrete, violet };
var Authority = class {
  /** send(id, msg) ; broadcast(msg) ; now() en ms. gap : intervalle minimal entre deux états ; beat : battement ; nav : trajets des violets (les essais en donnent un faux). */
  constructor({ match, send, broadcast, now: now2, store = new RecStore(24), gap = 80, beat = 1e3, nav = NAV }) {
    Object.assign(this, { match, send, broadcast, now: now2, store, gap, beat, nav });
    match.nav = nav;
    match.lire = (g) => this.store.done.get(g);
    this.seen = /* @__PURE__ */ new Map();
    this.acks = /* @__PURE__ */ new Map();
    this.hits = /* @__PURE__ */ new Map();
    this.hitNo = 0;
    this.states = /* @__PURE__ */ new Map();
    this.sentRev = 0;
    this.sentAt = 0;
    this.asked = /* @__PURE__ */ new Map();
    this.round = "";
    this.boums = /* @__PURE__ */ new Map();
  }
  /** Message déjà validé par protocol.check. Rend '' ou un code d'erreur à renvoyer. */
  receive(id2, m) {
    const M2 = this.match, now2 = this.now();
    if (m.q) {
      let a = this.acks.get(id2);
      if (!a) this.acks.set(id2, a = []);
      if (a.length < 64) a.push(m.q);
      let s = this.seen.get(id2);
      if (!s) this.seen.set(id2, s = /* @__PURE__ */ new Set());
      if (s.has(m.q)) return "";
      s.add(m.q);
      if (s.size > 200) s.delete(s.values().next().value);
    }
    switch (m.t) {
      case "hi": {
        const e = M2.join(id2, m.name, now2);
        if (e) this.forget(id2);
        return e;
      }
      // le refus peut se perdre en route : la même demande, répétée, le reçoit de nouveau
      case "bye":
        M2.leave(id2);
        this.forget(id2);
        break;
      case "ping":
        M2.latency(id2, m.l);
        this.send(id2, { t: "pong", c: m.c, s: now2 });
        break;
      case "ready":
        M2.ready(id2, m.b);
        break;
      case "start":
        M2.start(id2, m, now2);
        break;
      case "ld":
        M2.loaded(id2, m.r);
        break;
      case "st": {
        const p = M2.players.get(id2);
        if (p && p.st === 3) this.states.set(id2, m.s);
        break;
      }
      case "fin":
        M2.finish(id2, m, now2);
        this.#collect(id2);
        break;
      case "out":
        M2.giveUp(id2, m.r);
        break;
      case "gk":
        M2.ghostKill(id2, m.g, m.at, now2);
        break;
      case "gd":
        M2.ghostDerange(id2, m.g, m.at, now2);
        break;
      case "hit":
        if (M2.canHit(id2, m.to, now2) && this.hits.size < 64) {
          const k = ++this.hitNo;
          this.hits.set(k, { by: id2, to: m.to, end: now2 + 1500 });
          this.send(m.to, { t: "hq", k, by: id2, p: m.p });
        }
        break;
      case "hk": {
        const h = this.hits.get(m.k);
        if (h && h.to === id2) {
          this.hits.delete(m.k);
          if (m.ok) M2.desync(h.by, h.to, now2);
        }
        break;
      }
      case "bo": {
        const n = this.boums.get(id2) ?? 0;
        if (M2.phase === "run" && M2.players.get(id2)?.st === 3 && n < 60) {
          this.boums.set(id2, n + 1);
          this.broadcast({ t: "be", by: id2, k: m.k });
        }
        break;
      }
      case "rc":
        if (M2.attend(id2) && m.g === M2.gid(id2) && this.store.add(m)) this.#collect(id2);
        break;
      case "rq":
        this.serve(id2, m);
        break;
    }
    return "";
  }
  serve(id2, m) {
    const g = this.match.ghosts.find((g2) => g2.id === m.g), d = g && this.store.get(g);
    if (d) {
      for (const i of m.m) if (i * 3e3 < d.length) this.send(id2, chunk(m.g, d, i));
    }
  }
  #collect(id2) {
    const M2 = this.match, p = M2.players.get(id2);
    if (!M2.attend(id2)) return;
    const d = this.store.get({ id: M2.gid(id2), len: p.len, hash: p.hash });
    if (d) M2.recording(id2, d);
  }
  forget(id2) {
    this.seen.delete(id2);
    this.acks.delete(id2);
    this.states.delete(id2);
  }
  /** Positions en direct, regroupées en un message (transports avec serveur). */
  relay() {
    if (!this.states.size) return;
    const a = [...this.states];
    this.states.clear();
    this.broadcast({ t: "ps", a });
  }
  tick() {
    const M2 = this.match, now2 = this.now();
    for (const p of [...M2.awaiting(), ...M2.rendus()]) {
      this.#collect(p.id);
      if (!M2.attend(p.id)) continue;
      const g = M2.gid(p.id), got = this.store.got(g), a = this.asked.get(g);
      if (!a) this.asked.set(g, { got, at: now2 });
      else if (a.got !== got) {
        a.got = got;
        a.at = now2;
      } else if (now2 - a.at > 700) {
        a.at = now2;
        this.send(p.id, { t: "rq", g, m: this.store.missing({ id: g, len: p.len }) });
      }
    }
    M2.tick(now2);
    const key = M2.no + "." + M2.round + M2.phase;
    if (key !== this.round) {
      this.round = key;
      if (M2.phase !== "lobby" && M2.phase !== "podium") this.#charge(M2.era);
      if (M2.phase === "load") {
        this.asked.clear();
        this.boums.clear();
        this.states.clear();
        this.store.keep(new Set(M2.ghosts.map((g) => g.id)));
      }
    }
    for (const [k, h] of this.hits) if (now2 > h.end) this.hits.delete(k);
    for (const [id2, a] of this.acks) if (a.length) this.send(id2, { t: "ak", a: a.splice(0) });
    if (M2.rev !== this.sentRev && now2 - this.sentAt >= this.gap || now2 - this.sentAt >= this.beat) this.push(now2);
  }
  /** Le graphe de l'époque, au chargement de la manche (ou à la relève). Un échec ne bloque rien : on réessaie à la phase suivante, et au pire les violets de la manche ne tirent pas. */
  #charge(era2) {
    if (!this.nav.navPrete(era2)) Promise.resolve(this.nav.chargeNav(era2)).catch((e) => console.warn("[nav]", era2, e?.message ?? e));
  }
  push(now2 = this.now()) {
    this.sentRev = this.match.rev;
    this.sentAt = now2;
    this.broadcast(this.match.snapshot(now2));
  }
};

// server/server.mjs
var HERE = dirname(fileURLToPath(import.meta.url));
var LIMITS = { rooms: 30, roomsPerIp: 6, conns: 260, perIp: 16, posts: 32, late: 6e7, opensPerMin: 60, createsPerMin: 10, missPerMin: 15, msgs: 70, burst: 260, bytes: 9e4, bytesBurst: 4e5, message: 8192, body: 65536 };
var TYPES2 = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".mjs": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json", ".txt": "text/plain; charset=utf-8", ".svg": "image/svg+xml", ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg", ".avif": "image/avif", ".ico": "image/x-icon", ".mp3": "audio/mpeg", ".ogg": "audio/ogg", ".wav": "audio/wav", ".woff2": "font/woff2", ".glb": "model/gltf-binary", ".hdr": "application/octet-stream", ".wasm": "application/wasm", ".webmanifest": "application/manifest+json" };
var HEADERS = {
  "content-security-policy": "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data: blob:; font-src 'self'; media-src 'self' data: blob:; connect-src 'self' data: blob:; worker-src 'self' blob:; manifest-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'self'",
  "x-content-type-options": "nosniff",
  "referrer-policy": "no-referrer",
  "permissions-policy": "camera=(), microphone=(), geolocation=()",
  "cross-origin-opener-policy": "same-origin",
  "cross-origin-resource-policy": "same-origin"
};
function group(a) {
  const v4 = /(\d+\.){3}\d+$/.exec(a);
  if (v4 || !a.includes(":")) return v4?.[0] ?? a;
  const [h, t] = a.split("::"), x = h.split(":");
  if (t !== void 0) {
    const y = t.split(":");
    x.push(...Array(Math.max(0, 8 - x.length - y.length)).fill("0"), ...y);
  }
  return x.slice(0, 4).map((v) => (parseInt(v, 16) || 0).toString(16)).join(":") + "::/64";
}
var now = () => performance.timeOrigin + performance.now();
async function startServer({ host = "127.0.0.1", port = 0, dist = join(HERE, "../dist"), base = "/tuer-hier", timing = {}, limits = {}, nav, log = () => {
} } = {}) {
  const L2 = { ...LIMITS, ...limits }, rooms = /* @__PURE__ */ new Map(), sessions = /* @__PURE__ */ new Map(), conns = /* @__PURE__ */ new Set(), tickets = /* @__PURE__ */ new Map(), perIp = /* @__PURE__ */ new Map(), posts = /* @__PURE__ */ new Map(), rates = /* @__PURE__ */ new Map();
  let closing = false;
  const rate = (ip, kind, max) => {
    const k = kind + ip, t = Date.now();
    let r = rates.get(k);
    if (!r || t > r.end) rates.set(k, r = { n: 0, end: t + 6e4 });
    return ++r.n <= max;
  };
  const peek = (ip, kind, max) => {
    const r = rates.get(kind + ip);
    return !r || Date.now() > r.end || r.n < max;
  };
  const ipOf = (q2) => {
    const a = q2.socket.remoteAddress ?? "?", f = q2.headers["x-forwarded-for"];
    return group(f && /^(::ffff:)?127\.|^::1$/.test(a) ? String(f).split(",").pop().trim().slice(0, 45) : a);
  };
  function newRoom(ip) {
    let code;
    do
      code = makeCode();
    while (rooms.has(code));
    const room = { code, ip, conns: /* @__PURE__ */ new Map(), seq: 0, emptyAt: 0 }, match = new Match({ code, timing, strict: true });
    room.auth = new Authority({ match, now, nav, send: (id2, m) => {
      const c = room.conns.get(id2);
      if (c) push(c, JSON.stringify(m), m.t === "pong");
    }, broadcast: (m) => {
      const s = JSON.stringify(m), live = m.t === "ps";
      for (const c of room.conns.values()) push(c, s, live);
    } });
    rooms.set(code, room);
    return room;
  }
  function dropRoom(room) {
    rooms.delete(room.code);
    for (const [t, s] of sessions) if (s.room === room) sessions.delete(t);
    for (const c of [...room.conns.values()]) drop(c);
  }
  const late = () => {
    let n = 0;
    for (const c of conns) n += c.pending();
    return n;
  };
  function push(c, s, live) {
    const n = c.pending();
    if (live && n > 6e4) return;
    if (n > 3e6 || n > 3e5 && late() > L2.late) return drop(c);
    c.write(s);
  }
  function end(c, bye, sock) {
    const cut = () => sock()?.resetAndDestroy();
    if (c.pending() > 3e5) return cut();
    bye();
    setTimeout(cut, 1500).unref();
  }
  function enter(c, m) {
    if (m.v !== VERSION) return "version";
    const s = m.token && sessions.get(m.token);
    let room, id2, token;
    if (s && s.room.auth.match.players.has(s.id)) {
      ({ room, id: id2 } = s);
      token = m.token;
      const old = room.conns.get(id2);
      if (old) {
        push(old, '{"t":"err","k":"replaced"}');
        old.room = null;
        drop(old);
      }
      room.auth.match.online(id2, true, now());
    } else {
      if (m.code) {
        if (!peek(c.ip, "m", L2.missPerMin)) return "rate";
        room = rooms.get(m.code);
        if (!room) {
          rate(c.ip, "m", L2.missPerMin);
          return "code";
        }
      } else {
        let n = 0;
        for (const r of rooms.values()) n += r.ip === c.ip;
        if (rooms.size >= L2.rooms || n >= L2.roomsPerIp) return "rooms";
        if (!rate(c.ip, "c", L2.createsPerMin)) return "rate";
        room = newRoom(c.ip);
      }
      id2 = "p" + ++room.seq;
      const e = room.auth.match.join(id2, m.name, now());
      if (e) return e;
      token = randomBytes(16).toString("hex");
      sessions.set(token, { room, id: id2 });
    }
    c.room = room;
    c.id = id2;
    c.token = token;
    room.conns.set(id2, c);
    room.auth.sentAt = 0;
    return { t: "welcome", id: id2, token, code: room.code, now: now() };
  }
  function drop(c) {
    if (!conns.delete(c)) return;
    const n = perIp.get(c.ip) - 1;
    if (n > 0) perIp.set(c.ip, n);
    else perIp.delete(c.ip);
    const r = c.room;
    c.room = null;
    if (r && r.conns.get(c.id) === c) {
      r.conns.delete(c.id);
      r.auth.match.online(c.id, false, now());
    }
    c.close();
  }
  function add(ip, c) {
    if (closing || conns.size >= L2.conns) return "busy";
    if (!rate(ip, "o", L2.opensPerMin) || (perIp.get(ip) ?? 0) >= L2.perIp) return "rate";
    Object.assign(c, { ip, room: null, tokens: L2.burst, bytes: L2.bytesBurst, last: now(), bad: 0, at: now() });
    conns.add(c);
    perIp.set(ip, (perIp.get(ip) ?? 0) + 1);
    return "";
  }
  function receive(c, m, size) {
    const t = now(), dt = (t - c.last) / 1e3;
    c.last = t;
    c.tokens = Math.min(L2.burst, c.tokens + dt * L2.msgs) - 1;
    c.bytes = Math.min(L2.bytesBurst, c.bytes + dt * L2.bytes) - size;
    if (c.tokens < 0 || c.bytes < 0) {
      c.tokens = Math.max(-50, c.tokens);
      if (++c.bad > 300) drop(c);
      return;
    }
    if (!m || m.t === "hello" || m.t === "hi") {
      if (++c.bad > 20) drop(c);
      return;
    }
    if (!c.room) return;
    const r = c.room;
    r.auth.receive(c.id, m);
    if (m.t === "bye") {
      sessions.delete(c.token);
      drop(c);
    }
  }
  let beat = 0;
  const timer = setInterval(() => {
    const t = now();
    beat++;
    for (const r of rooms.values()) {
      try {
        r.auth.relay();
        r.auth.tick();
      } catch (e) {
        log("salon ferm\xE9 apr\xE8s une erreur : " + e.stack);
        dropRoom(r);
        continue;
      }
      if (!r.auth.match.players.size) {
        r.emptyAt ||= t;
        if (t - r.emptyAt > 1e3) dropRoom(r);
      } else r.emptyAt = 0;
    }
    if (beat % 15) return;
    for (const c of conns) {
      if (!c.room && t - c.at > 6e3) drop(c);
      else if (c.idle?.(t)) drop(c);
    }
    for (const [k, x] of tickets) if (t > x.end) {
      tickets.delete(k);
      if (!x.c.res) drop(x.c);
    }
    const d = Date.now();
    for (const [k, r] of rates) if (d > r.end) rates.delete(k);
    for (const [k, s] of sessions) if (!s.room.auth.match.players.has(s.id)) sessions.delete(k);
  }, 1e3 / 15);
  const wss = new import_websocket_server.default({ noServer: true, maxPayload: L2.message, perMessageDeflate: false });
  function onSocket(ws, ip, sock) {
    let beatAt = now(), alive = true;
    const c = { pending: () => ws.bufferedAmount, write: (s) => {
      if (ws.readyState === 1) ws.send(s);
    }, close: () => end(c, () => ws.close(), () => sock), idle: (t) => {
      if (t - beatAt < 15e3) return false;
      if (!alive) return true;
      alive = false;
      beatAt = t;
      ws.ping();
      return false;
    } };
    ws.on("error", () => {
    });
    ws.on("pong", () => {
      alive = true;
    });
    const e = add(ip, c);
    if (e) {
      c.write(JSON.stringify({ t: "err", k: e }));
      return c.close();
    }
    ws.on("message", (data, bin) => {
      const s = bin ? null : data.toString(), m = decode(s, C2A, L2.message);
      if (c.room || m?.t !== "hello") return receive(c, m, data.length);
      if (c.said) return;
      c.said = true;
      const w = enter(c, m);
      if (typeof w === "string") {
        c.write(JSON.stringify({ t: "err", k: w }));
        return drop(c);
      }
      c.write(JSON.stringify(w));
    });
    ws.on("close", () => drop(c));
  }
  const body = (q2) => new Promise((ok, no) => {
    let n = 0;
    const a = [];
    q2.on("data", (d) => {
      n += d.length;
      if (n > L2.body) {
        no(413);
        q2.destroy();
      } else a.push(d);
    });
    q2.on("end", () => {
      try {
        ok({ j: JSON.parse(Buffer.concat(a).toString()), n });
      } catch {
        no(400);
      }
    });
    q2.on("error", () => no(400));
  });
  const json = (r, code, o) => {
    r.writeHead(code, { ...HEADERS, "content-type": "application/json", "cache-control": "no-store" });
    r.end(JSON.stringify(o));
  };
  async function api(path, q2, r) {
    const ip = ipOf(q2);
    if (q2.method === "POST") {
      const n = posts.get(ip) ?? 0;
      if (n >= L2.posts) return json(r, 429, { k: "rate" });
      posts.set(ip, n + 1);
      r.on("close", () => {
        const k = posts.get(ip) - 1;
        if (k > 0) posts.set(ip, k);
        else posts.delete(ip);
      });
    }
    if (path === "/api/info" && (q2.method === "GET" || q2.method === "HEAD")) {
      let n = 0;
      for (const x of rooms.values()) n += x.conns.size;
      return json(r, 200, { ok: true, jeu: "tuer-hier", version: VERSION, ws: true, salons: rooms.size, joueurs: n });
    }
    if (path === "/api/open" && q2.method === "POST") {
      const { j } = await body(q2), m = check(j, C2A);
      if (m?.t !== "hello") return json(r, 400, { k: "bad" });
      const early = [];
      let size = 0;
      const c = { res: null, pending: () => c.res ? c.res.writableLength : size, write: (s) => {
        if (c.res) c.res.write("data: " + s + "\n\n");
        else {
          early.push(s);
          size += s.length;
        }
      }, close: () => {
        if (c.res) end(c, () => c.res.end(), () => c.res.socket);
      }, idle: (t) => {
        if (t - c.last > 9e4) return true;
        if (c.res && t - (c.ka ?? 0) > 12e3) {
          c.ka = t;
          c.res.write(": .\n\n");
        }
        return false;
      } };
      const e = add(ip, c);
      if (e) return json(r, 429, { k: e });
      const w = enter(c, m);
      if (typeof w === "string") {
        drop(c);
        return json(r, w === "code" ? 404 : 409, { k: w });
      }
      const ticket = randomBytes(16).toString("hex");
      tickets.set(ticket, { c, early, end: now() + 1e4 });
      return json(r, 200, { m: w, ticket });
    }
    if (path === "/api/sse" && q2.method === "GET") {
      const k = new URL(q2.url, "http://x").searchParams.get("k"), x = tickets.get(k);
      if (!x || !conns.has(x.c)) return json(r, 401, { k: "lost" });
      tickets.delete(k);
      r.writeHead(200, { ...HEADERS, "content-type": "text/event-stream", "cache-control": "no-store, no-transform", "x-accel-buffering": "no" });
      r.socket.setNoDelay(true);
      r.write(":" + " ".repeat(2048) + "\n\n");
      x.c.res = r;
      for (const s of x.early.splice(0)) x.c.write(s);
      r.on("close", () => drop(x.c));
      r.on("error", () => {
      });
      return;
    }
    if (path === "/api/send" && q2.method === "POST") {
      const { j, n } = await body(q2), s = typeof j?.token === "string" ? sessions.get(j.token) : null, c = s?.room.conns.get(s.id);
      if (!c) {
        if (s && j.m?.[0]?.t === "bye") {
          s.room.auth.receive(s.id, { t: "bye" });
          sessions.delete(j.token);
        }
        return json(r, 401, { k: "lost" });
      }
      if (!Array.isArray(j.m) || j.m.length > 20) return json(r, 400, { k: "bad" });
      for (const m of j.m) receive(c, check(m, C2A), n / j.m.length);
      r.writeHead(204, HEADERS);
      return r.end();
    }
    json(r, 404, { k: "bad" });
  }
  let root = null;
  try {
    root = realpathSync(dist);
  } catch {
    log("dist/ absent : lance \xAB npm run build \xBB.");
  }
  const zip = /* @__PURE__ */ new Map(), tags = /* @__PURE__ */ new Map(), GZ = promisify(gzip), BR = promisify(brotliCompress);
  const presse = (f, tag, br) => {
    const k = (br ? "b" : "g") + f;
    let z = zip.get(k);
    if (z?.tag !== tag) {
      if (zip.size > 60) zip.clear();
      zip.set(k, z = { tag, b: readFile(f).then((b) => br ? BR(b, { params: { [Z.BROTLI_PARAM_QUALITY]: 9, [Z.BROTLI_PARAM_SIZE_HINT]: b.length } }) : GZ(b, { level: 9 })) });
      z.b.catch(() => zip.delete(k));
    }
    return z.b;
  };
  function etag(f, st) {
    let t = tags.get(f);
    if (t?.at !== st.mtimeMs || t.size !== st.size) {
      if (tags.size > 500) tags.clear();
      tags.set(f, t = { at: st.mtimeMs, size: st.size, tag: `"${createHash("sha256").update(readFileSync(f)).digest("base64url").slice(0, 22)}"` });
    }
    return t.tag;
  }
  function file(path, q2, r) {
    const no = (code = 404) => {
      r.writeHead(code, { ...HEADERS, "content-type": "text/plain; charset=utf-8" });
      r.end(code === 404 ? "Introuvable" : "Refus\xE9");
    };
    if (q2.method !== "GET" && q2.method !== "HEAD") return no(405);
    let p;
    try {
      p = decodeURIComponent(path);
    } catch {
      return no(400);
    }
    if (/[\0\\]/.test(p) || p.split("/").some((x) => x.startsWith("."))) return no();
    if (p.endsWith("/")) p += "index.html";
    let f, st;
    const inside = (dir, name) => {
      try {
        const x = realpathSync(join(dir, name));
        if (x.startsWith(dir + sep) && (st = statSync(x)).isFile()) return x;
      } catch {
      }
      return null;
    };
    f = root && inside(root, p);
    if (!f && /^\/confidentialite\.(html|css)$/.test(p)) f = inside(realpathSync(HERE), p);
    if (!f) return no();
    const ext = extname(f).toLowerCase(), tag = etag(f, st);
    const h = { ...HEADERS, "content-type": TYPES2[ext] ?? "application/octet-stream", etag: tag, vary: "accept-encoding", "cache-control": /^\/(assets\/p\/[\w-]+-[0-9a-f]{10}\.bin|js\/[\w-]+-[0-9A-Z]{8}\.js)$/.test(p) ? "public, max-age=31536000, immutable" : "no-cache" };
    if (q2.headers["if-none-match"]?.includes(tag)) {
      r.writeHead(304, h);
      return r.end();
    }
    const ae = q2.headers["accept-encoding"] ?? "", br = /\bbr\b/.test(ae);
    if (/\.(html|js|css|json|svg|txt)$/.test(ext) && st.size < 8e6 && (br || /\bgzip\b/.test(ae))) {
      return void presse(f, tag, br).then((b) => {
        if (r.destroyed) return;
        r.writeHead(200, { ...h, "content-encoding": br ? "br" : "gzip", "content-length": b.length });
        r.end(q2.method === "HEAD" ? void 0 : b);
      }, () => {
        if (!r.headersSent) no(500);
      });
    }
    r.writeHead(200, { ...h, "content-length": st.size });
    if (q2.method === "HEAD") return r.end();
    pipeline(createReadStream(f), r, () => {
    });
  }
  const local = (u) => {
    let p = u.split(/[?#]/)[0];
    if (base && p.startsWith(base + "/")) p = p.slice(base.length);
    return p;
  };
  const server = http.createServer((q2, r) => {
    const p = local(q2.url);
    if (base && p === base) {
      r.writeHead(308, { location: base.slice(base.lastIndexOf("/") + 1) + "/" });
      return r.end();
    }
    if (!p.startsWith("/api/")) return file(p, q2, r);
    api(p, q2, r).catch((e) => {
      if (!r.headersSent && !r.destroyed) json(r, typeof e === "number" ? e : 500, { k: "bad" });
      if (typeof e !== "number") log("api : " + e.stack);
    });
  });
  server.headersTimeout = 6e4;
  server.requestTimeout = 75e3;
  server.keepAliveTimeout = 65e3;
  server.maxHeadersCount = 60;
  server.on("upgrade", (q2, s, head) => {
    s.on("error", () => {
    });
    if (closing || local(q2.url) !== "/api/ws") return s.end("HTTP/1.1 404 Not Found\r\nconnection: close\r\n\r\n");
    wss.handleUpgrade(q2, s, head, (ws) => onSocket(ws, ipOf(q2), s));
  });
  server.on("clientError", (e, s) => {
    if (e.code === "ERR_HTTP_REQUEST_TIMEOUT" || e.code === "ECONNRESET" || !s.writable || s._httpMessage) return s.destroy();
    s.end("HTTP/1.1 400 Bad Request\r\nconnection: close\r\n\r\n");
  });
  await new Promise((ok, no) => {
    server.once("error", no);
    server.listen(port, host, ok);
  });
  return {
    port: server.address().port,
    rooms,
    conns,
    stats: () => ({ salons: rooms.size, liaisons: conns.size, memoire: process.memoryUsage().rss }),
    async close() {
      if (closing) return;
      closing = true;
      clearInterval(timer);
      for (const c of [...conns]) {
        c.write('{"t":"err","k":"stop"}');
        drop(c);
      }
      rooms.clear();
      sessions.clear();
      await new Promise((ok) => {
        const h = setTimeout(ok, 3e3);
        server.close(() => {
          clearTimeout(h);
          ok();
        });
        setTimeout(() => server.closeAllConnections(), 300);
      });
    }
  };
}
if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { HOST = "127.0.0.1", PORT = "8080", BASE = "/tuer-hier" } = process.env, log = (s2) => console.log((/* @__PURE__ */ new Date()).toISOString(), s2);
  const s = await startServer({ host: HOST, port: Number(PORT), base: BASE.replace(/\/+$/, ""), log });
  log(`TUER HIER : http://${HOST}:${s.port}/`);
  for (const sig of ["SIGTERM", "SIGINT"]) process.once(sig, async () => {
    log("arr\xEAt");
    await s.close();
    process.exit(0);
  });
}
export {
  LIMITS,
  group,
  startServer
};
