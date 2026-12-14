<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Process;
use RuntimeException;
use Symfony\Component\Process\ExecutableFinder;

class Sauvegarder extends Command
{
    protected $signature = 'sauvegarde {--garder=14 : Nombre de sauvegardes à conserver}';

    protected $description = 'Sauvegarde la base dans storage/app/private/sauvegardes';

    public function handle(): int
    {
        $dossier = self::dossier();
        File::ensureDirectoryExists($dossier);
        $sql = $dossier.'/en-cours.sql';
        $fichier = $dossier.'/'.self::base()['database'].'-'.now()->format('Y-m-d-His').'.sql.gz';

        try {
            Process::timeout(600)->env(self::motDePasse())->run([
                self::outil('mysqldump', 'mariadb-dump'), ...self::connexion(),
                '--single-transaction', '--result-file='.$sql, self::base()['database'],
            ])->throw();
            // mysqldump termine par cette ligne : sans elle, la copie est incomplète.
            if (! str_contains((string) file_get_contents($sql, offset: max(0, filesize($sql) - 200)), 'Dump completed')) {
                throw new RuntimeException('Sauvegarde incomplète.');
            }
            self::copier($sql, 'compress.zlib://'.$fichier);
        } finally {
            File::delete($sql);
        }

        $anciennes = collect(File::glob($dossier.'/'.self::base()['database'].'-*.sql.gz'))->sortDesc()->skip(max(1, (int) $this->option('garder')));
        File::delete($anciennes->all());
        $this->info('Sauvegarde créée : '.$fichier);

        return self::SUCCESS;
    }

    public static function dossier(): string
    {
        return storage_path('app/private/sauvegardes');
    }

    public static function base(): array
    {
        return config('database.connections.mysql');
    }

    public static function connexion(): array
    {
        return ['--host='.self::base()['host'], '--port='.self::base()['port'], '--user='.self::base()['username']];
    }

    /** Passé par l'environnement pour ne pas apparaître dans la liste des processus. */
    public static function motDePasse(): array
    {
        return ['MYSQL_PWD' => (string) self::base()['password']];
    }

    /** Cherche l'outil dans le PATH, puis à côté de PHP (XAMPP). */
    public static function outil(string ...$noms): string
    {
        foreach ($noms as $nom) {
            if ($chemin = (new ExecutableFinder)->find($nom, null, [dirname(PHP_BINARY, 2).'/mysql/bin'])) {
                return $chemin;
            }
        }
        throw new RuntimeException("{$noms[0]} est introuvable : ajoutez le dossier bin de MySQL au PATH.");
    }

    public static function copier(string $source, string $cible): void
    {
        $entree = fopen($source, 'rb');
        $sortie = fopen($cible, 'wb');
        stream_copy_to_stream($entree, $sortie);
        fclose($entree);
        fclose($sortie);
    }
}
