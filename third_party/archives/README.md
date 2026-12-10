# Pinned build and runtime archives

## Norish source

`norish-source-0f147fe.tar.gz` is the Git archive of upstream Norish commit
[`0f147fe5cff3b49b763a602da36fcc0d935387e0`](https://github.com/norish-recipes/norish/commit/0f147fe5cff3b49b763a602da36fcc0d935387e0).
The archive retains the upstream license and excludes the documentation screenshots in
`apps/docs/static/img/screenshots`. SHA-256:
`8b5b6fe6d0d011a96dd79a699d9a553b3ec9cafcef391069506eec96e57fb619`.
`acdev build` verifies and extracts this archive before applying the repository's migration patches.

## Valkey runtime

`valkey-9.2.1-jammy-x86_64.tar.gz` preserves the bytes of the
[official Valkey Linux x86_64 archive](https://download.valkey.io/releases/valkey-9.2.1-jammy-x86_64.tar.gz).
`acdev build` verifies its SHA-256 before extracting it, including the upstream license.
SHA-256 is `5be088e5480e65d0824a6d9a95cf027aae56a4d6c115c19e00bc42bfbe602397`.

## Ubuntu OpenSSL compatibility library

`libssl3_3.0.2-0ubuntu1.30_amd64.deb` is the unmodified Ubuntu Jammy amd64 binary package used by the Valkey runtime. Size: 1,907,006 bytes. SHA256: `d1b4636e32ac6d3b95d583ac05ac548b1aa248414bae1c51b14f54be0f8fd7bc`.

Original official snapshot: https://snapshot.ubuntu.com/ubuntu/20261203T000000Z/pool/main/o/openssl/libssl3_3.0.2-0ubuntu1.30_amd64.deb

The verified archive is retained because the rolling pool removed this exact version and the snapshot returned repeated HTTP 500/503 during CI 47380699565. The version and checksum remain unchanged. `prepare-services.mjs` verifies these bytes before extraction and preserves the original Debian copyright file in `runtime/valkey/share/OpenSSL-COPYRIGHT`. This does not replace the licenses of any other component.

Ubuntu source package and patch history: https://launchpad.net/ubuntu/+source/openssl/3.0.2-0ubuntu1.30
