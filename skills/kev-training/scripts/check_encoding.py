#!/usr/bin/env python3
"""接收平台冻结方案，执行固定 Kev 原生测量并通过标准输出返回测量事实。"""
import importlib
import importlib.machinery
import importlib.util
import json
from pathlib import Path
import random
import sys


class CheckFailure(Exception):
    def __init__(self, code, detail):
        super().__init__(detail)
        self.failure = {'code': code, 'detail': detail}


def require(condition, code, detail):
    if not condition:
        raise CheckFailure(code, detail)


def load_native(kev_root):
    missing = [name for name in ('torch', 'transformers', 'datasets', 'pydantic') if importlib.util.find_spec(name) is None]
    require(not missing, 'missing_dependencies', 'Native Kev dependencies are unavailable: ' + ', '.join(missing))
    try:
        # Import installed dependencies before adding the checkout as a package path.
        for name in ('torch', 'transformers', 'datasets', 'pydantic'):
            importlib.import_module(name)
        require(not any(name == 'kev' or name.startswith('kev.') for name in sys.modules),
                'kev_already_imported', 'Run this check in a fresh process to pin native imports')
        spec = importlib.machinery.PathFinder.find_spec('kev', [str(kev_root)])
        require(spec is not None, 'kev_runtime_incomplete', 'The pinned checkout has no importable Kev package')
        package = importlib.util.module_from_spec(spec)
        sys.modules['kev'] = package
        if spec.loader is not None:
            spec.loader.exec_module(package)
        data = importlib.import_module('kev.data')
        model = importlib.import_module('kev.model')
        transformers = importlib.import_module('transformers')
        for module in (data, model, importlib.import_module('kev.api')):
            require(Path(module.__file__).resolve() == kev_root / 'kev' / (module.__name__.split('.')[-1] + '.py'),
                    'native_import_mismatch', 'Imported module is outside the pinned runtime')
        return data, model, transformers.AutoTokenizer
    except CheckFailure:
        raise
    except Exception as exc:
        raise CheckFailure('native_import_failed', 'Installed native dependencies cannot import Kev: ' + type(exc).__name__) from exc


class NativeProbe:
    def initialize(self, kev_root):
        self.data, self.model, self.tokenizer_class = load_native(Path(kev_root))
        return dict(max_state=self.model.MAX_STATE, max_branch=self.model.MAX_BRANCH, max_packed=self.model.MAX_PACKED)

    def open_tokenizer(self, base, revision, allow_download):
        try:
            self.tokenizer = self.tokenizer_class.from_pretrained(
                base, revision=revision, local_files_only=not allow_download, trust_remote_code=False)
        except Exception as exc:
            raise CheckFailure('tokenizer_unavailable',
                               'Pinned tokenizer could not be loaded: ' + type(exc).__name__) from exc
        tokens = list(self.model.SPECIAL)
        return dict(tokens=tokens, ids=[self.tokenizer.convert_tokens_to_ids(token) for token in tokens],
                    unknown_id=self.tokenizer.unk_token_id)

    def delimiters(self, tokens):
        return [self.tokenizer(token, add_special_tokens=False).input_ids for token in tokens]

    def load_partition(self, path):
        self.records = self.data.load_records(Path(path))
        return len(self.records)

    def materialize(self, record_index):
        self.record = self.records[record_index]
        self.variants = []
        return self.add_variant(self.record)

    def shuffle(self, seed):
        self.shuffled = self.data.augment(
            self.record, random.Random(seed), p_none=0, p_none_distract=0, p_distract=0)
        return self.shuffled

    def materialize_shuffle(self):
        return self.add_variant(self.shuffled)['materialized']

    def add_variant(self, request):
        internal = self.data.materialize(request)
        self.variants.append(internal)
        return {'request': request, 'materialized': internal}

    def encode(self, variant, max_state, max_branch, option_isolation):
        encoded = self.model.encode(self.tokenizer, self.variants[variant], strict=True, max_state=max_state,
                                    max_branch=max_branch, option_isolation=option_isolation)
        return {key: encoded.get(key) for key in ('state_truncated', 'labels', 'option_isolation', 'state_tokens', 'seg')} | {
            'packed_tokens': len(encoded['ids'])}

    def fits(self, variant, limits):
        return self.model.fits(self.variants[variant], self.tokenizer, **limits)


def main():
    if len(sys.argv) != 1 or sys.stdin.isatty():
        print('原生测量适配器由程序仓 check-encoding.mts 通过标准输入调用。', file=sys.stderr)
        return 2
    sys.dont_write_bytecode = True
    probe = NativeProbe()
    methods = {name: getattr(probe, name) for name in (
        'initialize', 'open_tokenizer', 'delimiters', 'load_partition', 'materialize', 'shuffle', 'materialize_shuffle',
        'encode', 'fits')}
    for line in sys.stdin:
        try:
            request = json.loads(line)
            result = methods[request['method']](*request['args'])
            reply = {'result': result}
            output = json.dumps(reply, ensure_ascii=False, allow_nan=False)
        except CheckFailure as exc:
            output = json.dumps({'error': exc.failure}, ensure_ascii=False, allow_nan=False)
        except Exception as exc:
            output = json.dumps({'error': {'detail': type(exc).__name__}})
        print(output, flush=True)
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
