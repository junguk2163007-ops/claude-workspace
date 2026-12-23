& {
  $ErrorActionPreference = 'Stop'
  [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
  $origin = '__ORIGIN__'
  Write-Host 'Poolbox 저장소 설정을 시작합니다. 값은 Backblaze에만 보냅니다.'
  $id = (Read-Host '1) Backblaze Master Key의 keyID').Trim()
  $sec = Read-Host '2) applicationKey (화면에 안 보여요. 오른쪽 클릭으로 붙여넣고 Enter)' -AsSecureString
  $key = [Net.NetworkCredential]::new('', $sec).Password.Trim()
  try {
    $basic = [Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes("${id}:${key}"))
    $auth = Invoke-RestMethod 'https://api.backblazeb2.com/b2api/v3/b2_authorize_account' -Headers @{ Authorization = "Basic $basic" }
    $st = $auth.apiInfo.storageApi
    $head = @{ Authorization = $auth.authorizationToken }
    function Call-B2($name, $body) {
      $bytes = [Text.Encoding]::UTF8.GetBytes((ConvertTo-Json $body -Depth 6))
      Invoke-RestMethod "$($st.apiUrl)/b2api/v3/$name" -Method Post -Headers $head -ContentType 'application/json' -Body $bytes
    }
    $cors = @(@{ corsRuleName = 'poolbox-web'; allowedOrigins = @($origin); allowedOperations = @('s3_get', 's3_head', 's3_put', 's3_delete'); allowedHeaders = @('*'); exposeHeaders = @('ETag'); maxAgeSeconds = 3600 })
    $life = @(@{ fileNamePrefix = ''; daysFromUploadingToHiding = $null; daysFromHidingToDeleting = 1 })
    $bucket = (Call-B2 'b2_list_buckets' @{ accountId = $auth.accountId }).buckets | Where-Object { $_.bucketName -like 'poolbox-*' } | Select-Object -First 1
    if ($bucket) {
      $bucket = Call-B2 'b2_update_bucket' @{ accountId = $auth.accountId; bucketId = $bucket.bucketId; corsRules = $cors; lifecycleRules = $life }
    } else {
      $name = 'poolbox-' + [guid]::NewGuid().ToString('N').Substring(0, 12)
      $bucket = Call-B2 'b2_create_bucket' @{ accountId = $auth.accountId; bucketName = $name; bucketType = 'allPrivate'; corsRules = $cors; lifecycleRules = $life }
    }
    $app = Call-B2 'b2_create_key' @{ accountId = $auth.accountId; keyName = 'poolbox-app'; bucketId = $bucket.bucketId; capabilities = @('listBuckets', 'listFiles', 'readFiles', 'writeFiles', 'deleteFiles') }
    $json = ConvertTo-Json @($st.s3ApiUrl, $bucket.bucketName, $app.applicationKeyId, $app.applicationKey) -Compress
    Set-Clipboard ('PB1:' + [Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes($json)))
    Write-Host ''
    Write-Host "완료! 버킷: $($bucket.bucketName)" -ForegroundColor Green
    Write-Host '연결 코드를 클립보드에 복사했어요. Poolbox의 "연결 코드" 칸에 Ctrl+V 하세요.' -ForegroundColor Green
  } catch {
    Write-Host "실패: $($_.Exception.Message) $($_.ErrorDetails.Message)" -ForegroundColor Red
  }
}
