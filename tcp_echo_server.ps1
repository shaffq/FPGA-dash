$ip = [System.Net.IPAddress]::Parse("192.168.8.204")
$port = 1222
$listener = New-Object System.Net.Sockets.TcpListener($ip, $port)

try {
    $listener.Start()
    Write-Host "Listening on $ip`:$port ..."

    while ($true) {
        $client = $listener.AcceptTcpClient()
        Write-Host "Connection established with $($client.Client.RemoteEndPoint)"

        $stream = $client.GetStream()
        $buffer = New-Object byte[] 1024

        while ($true) {
            $bytesRead = $stream.Read($buffer, 0, $buffer.Length)
            if ($bytesRead -eq 0) {
                Write-Host "Connection closed by client"
                break
            }
            $received = $buffer[0..($bytesRead - 1)]
            Write-Host "Received $bytesRead bytes: $([BitConverter]::ToString($received))"
            $stream.Write($received, 0, $bytesRead)
        }
        $client.Close()
    }
}
finally {
    $listener.Stop()
}